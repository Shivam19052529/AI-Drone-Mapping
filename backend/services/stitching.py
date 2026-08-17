from pathlib import Path

import cv2


IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}


def create_orthophoto(upload_folder: str, output_path: str) -> str:
    upload_dir = Path(upload_folder)
    output_file = Path(output_path)

    image_paths = sorted(
        path
        for path in upload_dir.iterdir()
        if path.is_file() and path.suffix.lower() in IMAGE_EXTENSIONS
    )

    if len(image_paths) < 2:
        raise ValueError(
            "Orthophoto generation ke liye minimum 2 overlapping images required hain."
        )

    images = []

    for path in image_paths:
        image = cv2.imread(str(path))

        if image is None:
            continue

        # Bahut large images ko temporarily resize karke stitching stable banate hain
        height, width = image.shape[:2]
        max_width = 1800

        if width > max_width:
            scale = max_width / width
            image = cv2.resize(
                image,
                None,
                fx=scale,
                fy=scale,
                interpolation=cv2.INTER_AREA,
            )

        images.append(image)

    if len(images) < 2:
        raise ValueError(
            "Kam se kam 2 valid JPG/PNG images required hain."
        )

    stitcher = cv2.Stitcher_create(cv2.Stitcher_SCANS)

    status, panorama = stitcher.stitch(images)

    if status == cv2.Stitcher_ERR_NEED_MORE_IMGS:
        raise ValueError(
            "Images me enough overlap ya matching features nahi mile. "
            "40–70% overlap wali drone images upload karein."
        )

    if status == cv2.Stitcher_ERR_HOMOGRAPHY_EST_FAIL:
        raise ValueError(
            "Image alignment fail hua. Same area ki overlapping images upload karein."
        )

    if status == cv2.Stitcher_ERR_CAMERA_PARAMS_ADJUST_FAIL:
        raise ValueError(
            "Camera parameter estimation fail hua. Similar angle aur height wali images use karein."
        )

    if status != cv2.Stitcher_OK or panorama is None:
        raise RuntimeError(
            f"Orthophoto stitching fail hua. OpenCV status: {status}"
        )

    output_file.parent.mkdir(parents=True, exist_ok=True)

    saved = cv2.imwrite(str(output_file), panorama)

    if not saved:
        raise RuntimeError("Generated orthophoto output folder me save nahi ho saka.")

    return str(output_file)