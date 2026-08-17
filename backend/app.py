from pathlib import Path
from typing import Annotated
from uuid import uuid4

from fastapi import FastAPI, File, HTTPException, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from services.detection import run_ai_detection
from services.image_metadata import inspect_scale_metadata
from services.layer_rendering import render_layer_overlay
from services.stitching import create_orthophoto
from services.vectorization import GEOJSON_FILENAMES, VectorizationError, vectorize_all_layers

app = FastAPI(
    title="AI Drone Mapper API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
OUTPUT_DIR = BASE_DIR / "outputs"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
}

MAX_FILE_SIZE = 20 * 1024 * 1024

ALLOWED_LAYERS = {"building", "road", "vegetation", "water"}


def _latest_uploaded_image() -> Path | None:
    image_paths = sorted(
        [
            path
            for path in UPLOAD_DIR.iterdir()
            if path.is_file() and path.suffix.lower() in {".jpg", ".jpeg", ".png"}
        ],
        key=lambda path: path.stat().st_mtime,
        reverse=True,
    )

    return image_paths[0] if image_paths else None


@app.get("/")
async def root():
    return {
        "message": "AI Drone Mapper API is running",
        "status": "ok",
    }


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
    }


@app.post("/api/upload")
async def upload_drone_images(
    files: Annotated[
        list[UploadFile],
        File(description="Select multiple JPG or PNG drone images"),
    ],
):
    if not files:
        raise HTTPException(
            status_code=400,
            detail="At least one drone image is required.",
        )

    saved_files = []

    for uploaded_file in files:

        if uploaded_file.content_type not in ALLOWED_TYPES:
            await uploaded_file.close()

            raise HTTPException(
                status_code=415,
                detail=f"{uploaded_file.filename}: only JPG and PNG are allowed.",
            )

        contents = await uploaded_file.read()

        if len(contents) > MAX_FILE_SIZE:
            await uploaded_file.close()

            raise HTTPException(
                status_code=413,
                detail=f"{uploaded_file.filename}: maximum size is 20 MB.",
            )

        extension = ALLOWED_TYPES[uploaded_file.content_type]
        stored_name = f"{uuid4().hex}{extension}"

        saved_path = UPLOAD_DIR / stored_name
        saved_path.write_bytes(contents)

        await uploaded_file.close()

        saved_files.append(
            {
                "original_name": uploaded_file.filename,
                "stored_name": stored_name,
                "content_type": uploaded_file.content_type,
                "size": len(contents),
                "path": f"uploads/{stored_name}",
            }
        )

    return {
        "message": "Drone images uploaded successfully.",
        "image_count": len(saved_files),
        "files": saved_files,
    }


@app.post("/api/generate-orthophoto")
async def generate_orthophoto():
    try:
        output = OUTPUT_DIR / "orthophoto.jpg"

        result = create_orthophoto(
            str(UPLOAD_DIR),
            str(output),
        )

        return {
            "message": "Orthophoto generated successfully.",
            "file": str(result),
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error),
        ) from error


@app.get("/api/orthophoto")
async def get_orthophoto():

    output = OUTPUT_DIR / "orthophoto.jpg"

    if not output.exists():
        raise HTTPException(
            status_code=404,
            detail="Orthophoto not found.",
        )

    return FileResponse(
        path=output,
        media_type="image/jpeg",
        filename="orthophoto.jpg",
    )
@app.post("/api/run-detection")
async def run_detection(gsd_meters_per_pixel: float | None = None):
    try:
        detection_output = OUTPUT_DIR / "detected-map.jpg"

        input_image = _latest_uploaded_image()

        if input_image is None:
            raise HTTPException(
                status_code=404,
                detail="Pehle orthophoto ya drone image upload karein.",
            )

        result = run_ai_detection(
            str(input_image),
            str(detection_output),
        )

        # Real km requires a real ground scale. This image's own metadata is
        # checked first (informational only — see image_metadata.py for why
        # it can't be turned into a GSD automatically); if the caller
        # supplied an explicit GSD, that's the only path that actually
        # produces road_length_km. Otherwise it stays null and the frontend
        # keeps showing pixels, never a fabricated distance.
        scale_metadata = inspect_scale_metadata(input_image)
        road_length_pixels = result["statistics"]["road_length_pixels"]

        if gsd_meters_per_pixel is not None and gsd_meters_per_pixel > 0:
            result["statistics"]["road_length_km"] = round(
                (road_length_pixels * gsd_meters_per_pixel) / 1000,
                3,
            )
            result["statistics"]["road_length_scale_source"] = "manual_gsd_input"
        else:
            result["statistics"]["road_length_km"] = None
            result["statistics"]["road_length_scale_source"] = "unavailable"

        result["statistics"]["scale_metadata"] = scale_metadata

        return {
            "message": "Detection completed successfully.",
            "input_file": input_image.name,
            "result_url": "/api/detection-result",
            **result,
        }

    except HTTPException:
        raise

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error),
        ) from error

@app.get("/api/detection-result")
async def get_detection_result():
    detection_output = OUTPUT_DIR / "detected-map.jpg"

    if not detection_output.exists():
        raise HTTPException(
            status_code=404,
            detail="Detection result abhi available nahi hai.",
        )

    return FileResponse(
        path=detection_output,
        media_type="image/jpeg",
        filename="detected-map.jpg",
    )


@app.get("/api/current-image")
async def get_current_image():
    input_image = _latest_uploaded_image()

    if input_image is None:
        raise HTTPException(
            status_code=404,
            detail="Koi image upload nahi hui hai.",
        )

    media_type = (
        "image/jpeg" if input_image.suffix.lower() in {".jpg", ".jpeg"} else "image/png"
    )

    return FileResponse(
        path=input_image,
        media_type=media_type,
        filename=input_image.name,
    )


@app.get("/api/detection-layer/{layer}")
async def get_detection_layer(layer: str):
    if layer not in ALLOWED_LAYERS:
        raise HTTPException(
            status_code=404,
            detail=f"Unknown layer '{layer}'.",
        )

    mask_path = OUTPUT_DIR / f"{layer}-mask.png"

    if not mask_path.exists():
        raise HTTPException(
            status_code=404,
            detail="Layer abhi available nahi hai. Pehle AI Detection run karein.",
        )

    try:
        png_bytes = render_layer_overlay(mask_path, layer)
    except ValueError as error:
        raise HTTPException(
            status_code=500,
            detail=str(error),
        ) from error

    return Response(content=png_bytes, media_type="image/png")


@app.post("/api/generate-gis-layers")
async def generate_gis_layers():
    try:
        summary = vectorize_all_layers(OUTPUT_DIR, OUTPUT_DIR)

        return {
            "message": "GIS layers generated successfully.",
            "layers": summary,
        }

    except VectorizationError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error),
        ) from error


@app.get("/api/gis-layers/{layer}")
async def get_gis_layer(layer: str):
    if layer not in GEOJSON_FILENAMES:
        raise HTTPException(
            status_code=404,
            detail=f"Unknown GIS layer '{layer}'.",
        )

    geojson_path = OUTPUT_DIR / GEOJSON_FILENAMES[layer]

    if not geojson_path.exists():
        raise HTTPException(
            status_code=404,
            detail="GIS layer abhi generate nahi hui. Pehle Generate GIS Layers chalayein.",
        )

    return FileResponse(
        path=geojson_path,
        media_type="application/geo+json",
        filename=geojson_path.name,
    )