"""
Turns a saved single-channel detection mask (white = detected, black =
background) into a transparent RGBA overlay PNG for the frontend to stack
over the base image. Presentation-only — does not touch detection logic.
"""

from pathlib import Path

import cv2
import numpy as np

# RGB, matched to the dashboard's existing Tailwind palette (cyan-400,
# pink-500, green-500, orange-500) so the layer legend dots and the overlays
# themselves are visually consistent.
LAYER_COLORS_RGB: dict[str, tuple[int, int, int]] = {
    "building": (236, 72, 153),
    "road": (34, 211, 238),
    "vegetation": (34, 197, 94),
    "water": (249, 115, 22),
}

OVERLAY_ALPHA = 190


def render_layer_overlay(mask_path: Path, layer: str) -> bytes:
    if layer not in LAYER_COLORS_RGB:
        raise ValueError(f"Unknown layer: {layer}")

    mask = cv2.imread(str(mask_path), cv2.IMREAD_GRAYSCALE)

    if mask is None:
        raise ValueError(f"Mask file read nahi ho paayi: {mask_path}")

    # Some OpenCV builds return grayscale reads as (H, W, 1) instead of
    # (H, W); normalize so the alpha-channel broadcast below is 2D-safe.
    if mask.ndim == 3:
        mask = mask[..., 0]

    red, green, blue = LAYER_COLORS_RGB[layer]

    bgra = np.zeros((mask.shape[0], mask.shape[1], 4), dtype=np.uint8)
    bgra[..., 0] = blue
    bgra[..., 1] = green
    bgra[..., 2] = red
    bgra[..., 3] = np.where(mask > 0, OVERLAY_ALPHA, 0).astype(np.uint8)

    success, buffer = cv2.imencode(".png", bgra)

    if not success:
        raise ValueError("Layer overlay PNG encode nahi ho saka.")

    return buffer.tobytes()
