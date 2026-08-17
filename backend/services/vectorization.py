"""
Converts saved detection mask PNGs into GeoJSON vector features.

The source images have no georeferencing/GSD metadata, so all coordinates
are in local image pixel space (x=column, y=row from the top-left corner) —
never fabricated as WGS84 lat/lon. Every FeatureCollection carries an
explicit `coordinate_mode: "local_image_pixels"` marker so downstream tools
and users can't mistake these for real-world coordinates.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import cv2
import numpy as np
from shapely.geometry import LineString, Polygon, mapping, shape
from skimage.morphology import skeletonize

MIN_POLYGON_AREA_PX = 30
MIN_HOLE_AREA_PX = 20
POLYGON_SIMPLIFY_TOLERANCE_PX = 1.5

MIN_LINE_LENGTH_PX = 15
LINE_SIMPLIFY_TOLERANCE_PX = 1.5

_LAYER_ORDER = ("building", "vegetation", "water", "road")
_GEOMETRY_KIND = {
    "building": "polygon",
    "vegetation": "polygon",
    "water": "polygon",
    "road": "line",
}
GEOJSON_FILENAMES = {
    "building": "buildings.geojson",
    "vegetation": "vegetation.geojson",
    "water": "water.geojson",
    "road": "roads.geojson",
    "all": "all-layers.geojson",
}


class VectorizationError(ValueError):
    """Raised when a mask file is missing or unreadable."""


def _load_mask(path: Path) -> np.ndarray:
    mask = cv2.imread(str(path), cv2.IMREAD_GRAYSCALE)

    if mask is None:
        raise VectorizationError(f"Mask file read nahi ho paayi: {path}")

    # Some OpenCV builds return grayscale reads as (H, W, 1) instead of
    # (H, W); normalize so downstream shape math is 2D-safe.
    if mask.ndim == 3:
        mask = mask[..., 0]

    return mask


def _mask_to_polygon_features(mask: np.ndarray, class_name: str) -> list[dict[str, Any]]:
    binary = (mask > 0).astype(np.uint8)
    contours, hierarchy = cv2.findContours(binary, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)

    features: list[dict[str, Any]] = []

    if hierarchy is None:
        return features

    hierarchy = hierarchy[0]
    feature_id = 1

    for index, contour in enumerate(contours):
        next_idx, prev_idx, first_child, parent = hierarchy[index]

        if parent != -1:
            continue  # holes are consumed by their parent contour below

        if len(contour) < 3 or cv2.contourArea(contour) < MIN_POLYGON_AREA_PX:
            continue

        exterior = [(float(x), float(y)) for x, y in contour[:, 0, :]]

        holes: list[list[tuple[float, float]]] = []
        child = first_child
        while child != -1:
            hole_contour = contours[child]

            if len(hole_contour) >= 3 and cv2.contourArea(hole_contour) >= MIN_HOLE_AREA_PX:
                holes.append([(float(x), float(y)) for x, y in hole_contour[:, 0, :]])

            child = hierarchy[child][0]

        try:
            polygon = Polygon(exterior, holes)

            if not polygon.is_valid:
                polygon = polygon.buffer(0)

            polygon = polygon.simplify(POLYGON_SIMPLIFY_TOLERANCE_PX, preserve_topology=True)

        except Exception:
            continue

        if polygon.is_empty or not polygon.is_valid or polygon.area < MIN_POLYGON_AREA_PX:
            continue

        if polygon.geom_type not in ("Polygon", "MultiPolygon"):
            continue

        features.append(
            {
                "type": "Feature",
                "id": f"{class_name}-{feature_id}",
                "geometry": mapping(polygon),
                "properties": {
                    "id": feature_id,
                    "class": class_name,
                    "area_pixels": round(float(polygon.area), 2),
                },
            }
        )
        feature_id += 1

    return features


_NEIGHBOR_OFFSETS = [
    (-1, -1), (-1, 0), (-1, 1),
    (0, -1), (0, 1),
    (1, -1), (1, 0), (1, 1),
]


def _skeleton_pixel_paths(mask: np.ndarray) -> list[list[tuple[int, int]]]:
    """
    Splits a skeletonized binary mask into ordered pixel paths, breaking at
    endpoints (degree 1) and junctions (degree >= 3) so each path
    corresponds to one road segment between intersections, the way real
    road-network GIS data is structured. Closed loops with no
    endpoints/junctions (e.g. a roundabout) are each returned as one path.
    """
    skeleton = skeletonize(mask.astype(bool))
    ys, xs = np.nonzero(skeleton)

    if len(xs) == 0:
        return []

    coords: set[tuple[int, int]] = set(zip(ys.tolist(), xs.tolist()))

    def neighbors_of(point: tuple[int, int]) -> list[tuple[int, int]]:
        y, x = point
        return [
            (y + dy, x + dx)
            for dy, dx in _NEIGHBOR_OFFSETS
            if (y + dy, x + dx) in coords
        ]

    degree = {point: len(neighbors_of(point)) for point in coords}
    keypoints = {point for point, d in degree.items() if d != 2}

    visited_edges: set[frozenset[tuple[int, int]]] = set()
    paths: list[list[tuple[int, int]]] = []

    def walk(start: tuple[int, int], first_step: tuple[int, int]) -> list[tuple[int, int]]:
        path = [start, first_step]
        visited_edges.add(frozenset((start, first_step)))
        previous, current = start, first_step

        while current not in keypoints:
            candidates = [n for n in neighbors_of(current) if n != previous]

            if not candidates:
                break

            next_point = candidates[0]
            edge = frozenset((current, next_point))

            if edge in visited_edges:
                break

            visited_edges.add(edge)
            path.append(next_point)
            previous, current = current, next_point

        return path

    if keypoints:
        for keypoint in keypoints:
            for neighbor in neighbors_of(keypoint):
                edge = frozenset((keypoint, neighbor))

                if edge in visited_edges:
                    continue

                path = walk(keypoint, neighbor)

                if len(path) >= 2:
                    paths.append(path)
    else:
        # No endpoints/junctions at all -> the component is one closed loop.
        remaining = set(coords)

        while remaining:
            start = next(iter(remaining))
            path = [start]
            visited = {start}
            current = start

            while True:
                candidates = [n for n in neighbors_of(current) if n not in visited]

                if not candidates:
                    break

                current = candidates[0]
                path.append(current)
                visited.add(current)

            remaining -= visited

            if len(path) >= 2:
                paths.append(path)

    return paths


def _mask_to_line_features(mask: np.ndarray, class_name: str) -> list[dict[str, Any]]:
    if not (mask > 0).any():
        return []

    try:
        pixel_paths = _skeleton_pixel_paths(mask)
    except Exception:
        return []

    features: list[dict[str, Any]] = []
    feature_id = 1

    for pixel_path in pixel_paths:
        if len(pixel_path) < 2:
            continue

        coords = [(float(x), float(y)) for y, x in pixel_path]

        try:
            line = LineString(coords)

            if line.length < MIN_LINE_LENGTH_PX:
                continue

            simplified = line.simplify(LINE_SIMPLIFY_TOLERANCE_PX, preserve_topology=True)

        except Exception:
            continue

        if simplified.is_empty or simplified.geom_type != "LineString":
            continue

        if simplified.length < MIN_LINE_LENGTH_PX:
            continue

        features.append(
            {
                "type": "Feature",
                "id": f"{class_name}-{feature_id}",
                "geometry": mapping(simplified),
                "properties": {
                    "id": feature_id,
                    "class": class_name,
                    "length_pixels": round(float(simplified.length), 2),
                },
            }
        )
        feature_id += 1

    return features


def _build_feature_collection(
    features: list[dict[str, Any]],
    image_width: int,
    image_height: int,
) -> dict[str, Any]:
    return {
        "type": "FeatureCollection",
        "properties": {
            "coordinate_mode": "local_image_pixels",
            "coordinate_reference_system": None,
            "note": (
                "Coordinates are in local image pixel space (x=column, "
                "y=row measured from the top-left corner of the source "
                "image), NOT WGS84 latitude/longitude. This image has no "
                "georeferencing or ground-sample-distance metadata, so "
                "real-world coordinates are not available yet."
            ),
            "image_width": image_width,
            "image_height": image_height,
        },
        "features": features,
    }


def _write_and_validate_geojson(collection: dict[str, Any], path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)

    with open(path, "w", encoding="utf-8") as handle:
        json.dump(collection, handle)

    with open(path, "r", encoding="utf-8") as handle:
        reparsed = json.load(handle)

    if reparsed.get("type") != "FeatureCollection":
        raise VectorizationError(f"{path.name}: FeatureCollection type missing after write.")

    if reparsed.get("properties", {}).get("coordinate_mode") != "local_image_pixels":
        raise VectorizationError(f"{path.name}: coordinate_mode marker missing after write.")

    for feature in reparsed.get("features", []):
        geometry = feature.get("geometry")

        if geometry is None:
            raise VectorizationError(f"{path.name}: a feature has no geometry.")

        try:
            geometry_obj = shape(geometry)
        except Exception as error:
            raise VectorizationError(
                f"{path.name}: feature geometry could not be reconstructed: {error}"
            ) from error

        if not geometry_obj.is_valid:
            raise VectorizationError(f"{path.name}: feature geometry is invalid after write.")


def vectorize_all_layers(masks_dir: Path, output_dir: Path) -> dict[str, Any]:
    per_layer_features: dict[str, list[dict[str, Any]]] = {}
    image_width: int | None = None
    image_height: int | None = None

    for class_name in _LAYER_ORDER:
        mask_path = masks_dir / f"{class_name}-mask.png"

        if not mask_path.exists():
            raise VectorizationError(
                f"{class_name}-mask.png nahi mili. Pehle AI Detection run karein."
            )

        mask = _load_mask(mask_path)

        if image_width is None:
            image_height, image_width = mask.shape[:2]

        if _GEOMETRY_KIND[class_name] == "polygon":
            features = _mask_to_polygon_features(mask, class_name)
        else:
            features = _mask_to_line_features(mask, class_name)

        per_layer_features[class_name] = features

    assert image_width is not None and image_height is not None

    summary: dict[str, Any] = {}

    for class_name in _LAYER_ORDER:
        features = per_layer_features[class_name]
        collection = _build_feature_collection(features, image_width, image_height)
        output_path = output_dir / GEOJSON_FILENAMES[class_name]

        _write_and_validate_geojson(collection, output_path)

        summary[class_name] = {
            "feature_count": len(features),
            "file": GEOJSON_FILENAMES[class_name],
            "size_bytes": output_path.stat().st_size,
        }

    all_features = [
        feature
        for class_name in _LAYER_ORDER
        for feature in per_layer_features[class_name]
    ]
    all_collection = _build_feature_collection(all_features, image_width, image_height)
    all_path = output_dir / GEOJSON_FILENAMES["all"]

    _write_and_validate_geojson(all_collection, all_path)

    summary["all"] = {
        "feature_count": len(all_features),
        "file": GEOJSON_FILENAMES["all"],
        "size_bytes": all_path.stat().st_size,
    }

    return summary
