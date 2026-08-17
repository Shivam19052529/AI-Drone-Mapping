"""
Checks whether an uploaded image carries any usable geospatial scale
metadata (EXIF GPS, focal length, or DJI-style XMP flight data).

This is an honest presence check only — it does NOT attempt to compute a
ground-sample-distance from EXIF GPS altitude + focal length, because doing
so correctly also requires the camera's physical sensor width, which isn't
present in standard EXIF and would have to come from a per-camera-model
lookup table this project doesn't have. Guessing a sensor width would risk
producing a plausible-looking but silently wrong scale, which is worse than
clearly reporting "unavailable". If no usable metadata is found, callers
should fall back to an explicit user-supplied GSD instead.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

from PIL import ExifTags, Image

_GPS_IFD_TAG_ID = 0x8825


def inspect_scale_metadata(image_path: Path) -> dict[str, Any]:
    try:
        with Image.open(image_path) as image:
            exif = image.getexif()

            has_gps = _GPS_IFD_TAG_ID in exif and bool(exif.get_ifd(_GPS_IFD_TAG_ID))

            tag_names = {ExifTags.TAGS.get(tag_id, tag_id) for tag_id in exif.keys()}
            has_focal_length = "FocalLength" in tag_names

        raw_bytes = image_path.read_bytes()
        has_xmp = b"<x:xmpmeta" in raw_bytes

    except Exception:
        return {
            "has_gps": False,
            "has_focal_length": False,
            "has_xmp": False,
            "usable_for_auto_gsd": False,
        }

    return {
        "has_gps": has_gps,
        "has_focal_length": has_focal_length,
        "has_xmp": has_xmp,
        # Even with GPS + focal length present, computing a real GSD also
        # needs the camera's sensor width, which isn't available here.
        "usable_for_auto_gsd": False,
    }
