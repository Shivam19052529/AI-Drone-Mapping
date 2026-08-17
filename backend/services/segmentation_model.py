"""
Instance segmentation backend for aerial/drone imagery.

Uses FastSAM (a real-time, distilled Segment-Anything variant built on a
YOLOv8-seg backbone) for class-agnostic instance mask generation in a single
forward pass — this works at any viewing angle (including nadir/top-down
aerial views), unlike scene-parsing models trained on ground-level photos,
and is CPU-fast unlike vanilla SAM's point-grid search (~8s vs ~500s per
image in testing, with denser and more complete mask coverage since it's a
detector rather than a point-prompt sampler). Each mask is then bucketed into
building / road / vegetation / water via shape + color heuristics, since
FastSAM itself has no notion of semantic class.

`segment()` is the public contract the rest of the backend depends on.
Swapping in an aerial-specific semantic segmentation model later (e.g. one
trained on SpaceNet / DeepGlobe) only requires rewriting the internals here.
"""

from __future__ import annotations

import threading
from pathlib import Path
from typing import Any

import cv2
import numpy as np
from skimage.morphology import skeletonize

MODEL_DIR = Path(__file__).resolve().parent.parent / "models"
MODEL_CHECKPOINT = str(MODEL_DIR / "FastSAM-s.pt")
DEVICE = "cpu"

INFERENCE_IMAGE_SIZE = 1024
CONFIDENCE_THRESHOLD = 0.35
IOU_THRESHOLD = 0.9

# Ignore masks smaller than this fraction of the image (noise / slivers).
MIN_MASK_AREA_FRACTION = 0.00015

# A mask that fails vegetation/water/building is only a road *candidate* if
# it's roughly gray/asphalt-toned. This is a loose, permissive pre-filter —
# color is deliberately weak supporting evidence here, not the decision
# maker. The actual road/not-road decision happens in _extract_road_network()
# based on network geometry (elongation, connectedness, skeleton length,
# width consistency), not color.
ROAD_CANDIDATE_SAT_MAX = 45
ROAD_CANDIDATE_VALUE_MIN = 35
ROAD_CANDIDATE_VALUE_MAX = 225

# Small closing kernel to bridge gaps in the road candidate raster caused by
# parked cars, tree canopy shadows, and lane-marking contrast breaks, so a
# physically continuous street doesn't get fragmented into disconnected
# blobs before network analysis.
ROAD_CLOSE_KERNEL_PX = 7

ROAD_MIN_COMPONENT_AREA_FRACTION = 0.00008
ROAD_MIN_SKELETON_LENGTH_PX = 20
# skeleton_length / sqrt(area): grows with elongation (~sqrt(L/W) for a
# strip of length L, width W), stays near 1 for blob-like shapes such as
# parking lots or plazas. Roads are long relative to their width; parking
# lots/plazas are not. This threshold is intentionally modest because the
# width-opening step (below) already strips out wide blobs beforehand — its
# remaining job is just rejecting short stub fragments, not blob/strip
# separation.
ROAD_MIN_ELONGATION_SCORE = 1.4
# Coefficient of variation of local width sampled along the skeleton.
# Roads keep a fairly constant width; irregular blobs (rooftops, lots) don't.
ROAD_MAX_WIDTH_CV = 0.75

# A road-candidate raster built from a loose color/coverage pre-filter is
# dominated by non-road clutter (driveways, dirt, shadowed lawns, sidewalks)
# that happens to share the same grayish tone. Rather than trying to reject
# that clutter by shape *after* it has fused into large blobs (which also
# destroys the genuine road pixels trapped inside those blobs), strip wide
# regions out structurally first: morphological opening with a disk larger
# than a road's width erases anything narrower than the disk and leaves wide
# blobs untouched, so subtracting the opened image from the candidate raster
# isolates exactly the thin, road-width structures. This is scale-relative
# (a fraction of the image's shorter side) since actual road width in pixels
# depends on unknown capture altitude/GSD — see module docstring caveat.
ROAD_WIDTH_OPEN_FRACTION = 0.012
ROAD_WIDTH_OPEN_MIN_PX = 9

# Excludes elongated strips (roads, driveways, parking aisles) from ever
# being classified as buildings, regardless of how solid/rectangular they
# look — those are handled by the road-network extractor instead.
BUILDING_MAX_ASPECT_RATIO = 3.0

CATEGORIES = ("building", "road", "vegetation", "water")


class ModelLoadError(RuntimeError):
    """Raised when the segmentation model fails to download or load."""


class ModelInferenceError(RuntimeError):
    """Raised when segmentation inference fails on a given image."""


class _ModelCache:
    model: Any = None
    lock = threading.Lock()


_cache = _ModelCache()


def _get_model():
    if _cache.model is not None:
        return _cache.model

    with _cache.lock:
        if _cache.model is not None:
            return _cache.model

        try:
            MODEL_DIR.mkdir(parents=True, exist_ok=True)

            from ultralytics import FastSAM

            model = FastSAM(MODEL_CHECKPOINT)

        except Exception as error:
            raise ModelLoadError(
                "AI segmentation model (FastSAM) load/download failed. "
                "Check internet connectivity for the first run (weights are "
                f"fetched automatically). Original error: {error}"
            ) from error

        _cache.model = model

        return model


def _mask_shape_features(mask_u8: np.ndarray) -> dict[str, float] | None:
    contours, _ = cv2.findContours(
        mask_u8,
        cv2.RETR_EXTERNAL,
        cv2.CHAIN_APPROX_SIMPLE,
    )

    if not contours:
        return None

    contour = max(contours, key=cv2.contourArea)
    area = cv2.contourArea(contour)

    if area <= 0:
        return None

    hull = cv2.convexHull(contour)
    hull_area = cv2.contourArea(hull)
    solidity = (area / hull_area) if hull_area > 0 else 0.0

    (_, (rect_w, rect_h), _) = cv2.minAreaRect(contour)
    long_side = max(rect_w, rect_h)
    short_side = max(min(rect_w, rect_h), 1e-6)
    aspect_ratio = long_side / short_side
    rect_area = rect_w * rect_h
    extent = (area / rect_area) if rect_area > 0 else 0.0

    return {
        "solidity": solidity,
        "aspect_ratio": aspect_ratio,
        "extent": extent,
    }


def _classify_mask(
    hue: float,
    saturation: float,
    value: float,
    value_std: float,
    shape: dict[str, float],
    area_fraction: float,
) -> str | None:
    # Vegetation: green hues, reasonably saturated and bright.
    if 30 <= hue <= 90 and saturation > 40 and value > 40:
        return "vegetation"

    # Water: blue/cyan hues, smooth/uniform (low local brightness variance).
    if 85 <= hue <= 140 and saturation > 15 and value_std < 25:
        return "water"

    # Building: compact, convex, roughly rectangular rooftop-sized blob.
    # Roof color varies too much to use as a signal, so this relies on
    # shape. The aspect-ratio cap keeps elongated strips (roads, driveways,
    # parking aisles) out of the building bucket — those are handled
    # separately by the road-network extractor, which needs the full
    # image's worth of candidate pixels rather than a single instance mask.
    if (
        shape["solidity"] > 0.75
        and shape["extent"] > 0.5
        and shape["aspect_ratio"] < BUILDING_MAX_ASPECT_RATIO
        and 0.00015 < area_fraction < 0.06
    ):
        return "building"

    return None


def _is_road_candidate(saturation: float, value: float) -> bool:
    """Loose asphalt/concrete color test — necessary but not sufficient."""
    return (
        saturation < ROAD_CANDIDATE_SAT_MAX
        and ROAD_CANDIDATE_VALUE_MIN < value < ROAD_CANDIDATE_VALUE_MAX
    )


def _extract_road_network(candidate_mask: np.ndarray) -> tuple[np.ndarray, float]:
    """
    Filter a noisy road-candidate raster down to genuine road network
    components using geometry: width (via structural opening), elongation,
    connectedness (via a small closing pass that bridges car/shadow gaps),
    skeleton length, and width consistency. This is what actually separates
    roads from rooftops and parking lots/plazas, not the color pre-filter
    that built the candidates.
    """
    height, width = candidate_mask.shape
    total_pixels = height * width

    closed = cv2.morphologyEx(
        candidate_mask.astype(np.uint8),
        cv2.MORPH_CLOSE,
        np.ones((ROAD_CLOSE_KERNEL_PX, ROAD_CLOSE_KERNEL_PX), dtype=np.uint8),
    )

    open_radius = max(
        ROAD_WIDTH_OPEN_MIN_PX,
        round(min(height, width) * ROAD_WIDTH_OPEN_FRACTION),
    )
    wide_kernel = cv2.getStructuringElement(
        cv2.MORPH_ELLIPSE,
        (open_radius * 2 + 1, open_radius * 2 + 1),
    )
    wide_blobs = cv2.morphologyEx(closed, cv2.MORPH_OPEN, wide_kernel)
    thin_only = closed & ~wide_blobs

    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(
        thin_only,
        connectivity=8,
    )

    final_mask = np.zeros((height, width), dtype=bool)
    component_quality: list[float] = []

    for label in range(1, num_labels):
        area = int(stats[label, cv2.CC_STAT_AREA])
        area_fraction = area / total_pixels

        if area_fraction < ROAD_MIN_COMPONENT_AREA_FRACTION:
            continue

        component_mask = (labels == label).astype(np.uint8)

        skeleton = skeletonize(component_mask.astype(bool))
        skeleton_length = int(np.count_nonzero(skeleton))

        if skeleton_length < ROAD_MIN_SKELETON_LENGTH_PX:
            continue

        elongation_score = float(skeleton_length / np.sqrt(max(area, 1)))

        if elongation_score < ROAD_MIN_ELONGATION_SCORE:
            continue

        distance = cv2.distanceTransform(component_mask, cv2.DIST_L2, 5)
        widths = distance[skeleton] * 2.0

        if widths.size == 0:
            continue

        width_mean = float(widths.mean())
        width_std = float(widths.std())
        width_cv = (width_std / width_mean) if width_mean > 0 else 999.0

        if width_cv > ROAD_MAX_WIDTH_CV:
            continue

        # Keep only the original (pre-closing) candidate pixels within this
        # surviving component, so gap-bridging pixels (e.g. a strip of grass
        # between two road fragments) don't get painted as road even though
        # they helped establish connectivity for the decision above.
        final_mask |= component_mask.astype(bool) & candidate_mask

        elongation_quality = min(
            1.0,
            elongation_score / (ROAD_MIN_ELONGATION_SCORE * 2),
        )
        width_quality = max(0.0, 1.0 - width_cv)
        component_quality.append((elongation_quality + width_quality) / 2)

    confidence = (
        round(sum(component_quality) / len(component_quality), 4)
        if component_quality
        else 0.0
    )

    return final_mask, confidence


def segment(image_rgb: np.ndarray) -> dict[str, Any]:
    """
    Run instance segmentation + heuristic classification on an RGB image
    (H, W, 3) uint8 array.

    Returns:
        {
            "masks": {"building": bool[H,W], "road": ..., "vegetation": ..., "water": ...},
            "confidence": {"building": float, "road": ..., "vegetation": ..., "water": ...},
        }
    """
    model = _get_model()

    height, width = image_rgb.shape[:2]
    total_pixels = height * width

    try:
        image_bgr = cv2.cvtColor(image_rgb, cv2.COLOR_RGB2BGR)

        results = model(
            image_bgr,
            device=DEVICE,
            retina_masks=True,
            imgsz=INFERENCE_IMAGE_SIZE,
            conf=CONFIDENCE_THRESHOLD,
            iou=IOU_THRESHOLD,
            verbose=False,
        )

        prediction = results[0]

        if prediction.masks is None:
            raw_masks: list[np.ndarray] = []
            raw_scores: list[float] = []
        else:
            raw_masks = prediction.masks.data.cpu().numpy()
            raw_scores = prediction.boxes.conf.cpu().numpy().tolist()

    except ModelLoadError:
        raise

    except Exception as error:
        raise ModelInferenceError(
            f"AI segmentation inference failed on this image: {error}"
        ) from error

    hsv = cv2.cvtColor(image_rgb, cv2.COLOR_RGB2HSV)
    saturation_channel = hsv[..., 1]
    value_channel = hsv[..., 2]

    order = np.argsort([-float(score) for score in raw_scores])

    non_road_categories = tuple(category for category in CATEGORIES if category != "road")
    category_masks = {category: np.zeros((height, width), dtype=bool) for category in CATEGORIES}
    category_scores: dict[str, list[float]] = {category: [] for category in non_road_categories}
    claimed = np.zeros((height, width), dtype=bool)
    sam_coverage = np.zeros((height, width), dtype=bool)
    road_candidates = np.zeros((height, width), dtype=bool)

    for index in order:
        mask = np.asarray(raw_masks[index]).astype(bool)

        if mask.shape != (height, width):
            mask = cv2.resize(
                mask.astype(np.uint8),
                (width, height),
                interpolation=cv2.INTER_NEAREST,
            ).astype(bool)

        sam_coverage |= mask

        area_fraction = float(mask.sum()) / total_pixels
        saturation = float(saturation_channel[mask].mean())
        value = float(value_channel[mask].mean())

        category = None

        if area_fraction >= MIN_MASK_AREA_FRACTION:
            shape = _mask_shape_features(mask.astype(np.uint8))

            if shape is not None:
                hue = float(hsv[..., 0][mask].mean())
                value_std = float(value_channel[mask].std())

                category = _classify_mask(
                    hue,
                    saturation,
                    value,
                    value_std,
                    shape,
                    area_fraction,
                )

        if category is not None:
            unclaimed = mask & ~claimed

            if unclaimed.sum() / total_pixels < MIN_MASK_AREA_FRACTION:
                continue

            category_masks[category] |= unclaimed
            claimed |= unclaimed
            category_scores[category].append(float(raw_scores[index]))
            continue

        # Not vegetation/water/building — a candidate for the road network
        # extractor if its color is at least plausible (weak pre-filter;
        # the real decision happens in _extract_road_network via geometry).
        if _is_road_candidate(saturation, value):
            road_candidates |= mask & ~claimed

    # FastSAM doesn't propose an instance mask for every pixel. Thin roads
    # in particular can fall entirely outside its coverage, so pixels it
    # never segmented at all are still eligible as road candidates via the
    # same loose color pre-filter, applied directly on the raw image.
    uncovered = ~sam_coverage & ~claimed
    loose_road = (
        uncovered
        & (saturation_channel < ROAD_CANDIDATE_SAT_MAX)
        & (value_channel > ROAD_CANDIDATE_VALUE_MIN)
        & (value_channel < ROAD_CANDIDATE_VALUE_MAX)
    )
    road_candidates |= loose_road

    road_mask, road_confidence = _extract_road_network(road_candidates)
    category_masks["road"] = road_mask

    confidence = {
        category: (round(sum(scores) / len(scores), 4) if scores else 0.0)
        for category, scores in category_scores.items()
    }
    confidence["road"] = road_confidence

    return {"masks": category_masks, "confidence": confidence}
