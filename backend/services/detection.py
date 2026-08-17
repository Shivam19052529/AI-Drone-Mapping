from pathlib import Path
from typing import Any

import cv2
import numpy as np
from skimage.morphology import skeletonize

from services.segmentation_model import (
    ModelInferenceError,
    ModelLoadError,
    segment,
)

COLORS = {
    "building": (180, 70, 255),
    "road": (0, 220, 255),
    "vegetation": (60, 210, 80),
    "water": (255, 130, 40),
}

MIN_BUILDING_AREA_PX = 40


def _building_count(building_mask: np.ndarray) -> int:
    mask_u8 = building_mask.astype(np.uint8)

    cleaned = cv2.morphologyEx(
        mask_u8,
        cv2.MORPH_OPEN,
        np.ones((3, 3), dtype=np.uint8),
    )

    num_labels, _, stats, _ = cv2.connectedComponentsWithStats(
        cleaned,
        connectivity=8,
    )

    count = 0

    for label in range(1, num_labels):
        if stats[label, cv2.CC_STAT_AREA] > MIN_BUILDING_AREA_PX:
            count += 1

    return count


def _road_length_pixels(road_mask: np.ndarray) -> int:
    if not road_mask.any():
        return 0

    skeleton = skeletonize(road_mask)

    return int(np.count_nonzero(skeleton))


def _percentage(mask: np.ndarray, total_pixels: int) -> float:
    return round((int(np.count_nonzero(mask)) / total_pixels) * 100, 2)


def run_ai_detection(
    image_path: str,
    output_path: str,
) -> dict[str, Any]:
    source = Path(image_path)
    destination = Path(output_path)

    if not source.exists():
        raise ValueError("Detection input image nahi mili.")

    image = cv2.imread(str(source))

    if image is None:
        raise ValueError("Uploaded image read nahi ho paayi.")

    image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)

    try:
        segmentation = segment(image_rgb)
    except (ModelLoadError, ModelInferenceError) as error:
        raise RuntimeError(str(error)) from error

    masks = segmentation["masks"]
    confidence = segmentation["confidence"]

    building_mask = masks["building"]
    road_mask = masks["road"]
    vegetation_mask = masks["vegetation"]
    water_mask = masks["water"]

    overlay = np.zeros_like(image)
    overlay[vegetation_mask] = COLORS["vegetation"]
    overlay[water_mask] = COLORS["water"]
    overlay[road_mask] = COLORS["road"]
    overlay[building_mask] = COLORS["building"]

    combined_mask = (
        vegetation_mask | water_mask | road_mask | building_mask
    ).astype(np.uint8) * 255

    blended = cv2.addWeighted(image, 0.52, overlay, 0.48, 0)

    result = image.copy()
    result[combined_mask > 0] = blended[combined_mask > 0]

    destination.parent.mkdir(parents=True, exist_ok=True)

    if not cv2.imwrite(str(destination), result):
        raise RuntimeError("Detection result save nahi ho saka.")

    mask_files = {
        "building": "building-mask.png",
        "road": "road-mask.png",
        "vegetation": "vegetation-mask.png",
        "water": "water-mask.png",
    }

    for category, filename in mask_files.items():
        mask_image = (masks[category].astype(np.uint8)) * 255
        cv2.imwrite(str(destination.parent / filename), mask_image)

    total_pixels = image.shape[0] * image.shape[1]

    overall_confidence = round(
        sum(confidence.values()) / len(confidence),
        4,
    )

    return {
        "output_path": str(destination),
        "image_width": image.shape[1],
        "image_height": image.shape[0],
        "statistics": {
            "building_count": _building_count(building_mask),
            "road_length_pixels": _road_length_pixels(road_mask),
            "road_length_unit": "px",
            "is_road_length_estimated": True,
            "vegetation_percentage": _percentage(vegetation_mask, total_pixels),
            "water_percentage": _percentage(water_mask, total_pixels),
            "confidence": overall_confidence,
            "confidence_by_layer": {
                key: round(value, 4) for key, value in confidence.items()
            },
        },
    }
