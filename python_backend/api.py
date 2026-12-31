from io import BytesIO
from pathlib import Path
import tempfile

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from PIL import Image, ImageOps
from starlette.concurrency import run_in_threadpool

from python_backend.image_processor import enhance_image

RAW_EXTENSIONS = {".dng", ".cr2", ".cr3", ".nef", ".arw", ".raf", ".orf", ".rw2"}
STANDARD_EXTENSIONS = {".jpg", ".jpeg", ".png", ".tif", ".tiff", ".webp"}
MAX_STANDARD_UPLOAD_BYTES = 20 * 1024 * 1024
MAX_RAW_UPLOAD_BYTES = 60 * 1024 * 1024
MAX_RAW_PIXELS = 100_000_000
RAW_PREVIEW_MAX_DIMENSION = 2560
MAX_OBJECT_REMOVAL_PIXELS = 40_000_000
MAX_OBJECT_REMOVAL_MASK_BYTES = 60 * 1024 * 1024

app = FastAPI(
    title="PIXORA AI Backend",
    description="Local image processing backend for PIXORA AI",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8081",
        "http://127.0.0.1:8081",
        "http://localhost:8080",
        "http://127.0.0.1:8080",
        "http://localhost:8787",
        "http://127.0.0.1:8787",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
    expose_headers=["X-Pixora-Width", "X-Pixora-Height"],
)


def decode_raw_image(
    input_path: Path,
    no_auto_bright: bool = False,
    max_pixels: int = MAX_RAW_PIXELS,
) -> Image.Image:
    try:
        import rawpy
    except (ImportError, OSError) as error:
        raise HTTPException(
            status_code=503,
            detail="RAW decoding requires rawpy in the Python environment running this API.",
        ) from error

    try:
        with rawpy.imread(str(input_path)) as raw_image:
            sizes = raw_image.sizes
            if sizes.width * sizes.height > max_pixels:
                raise HTTPException(
                    status_code=413,
                    detail=f"RAW image resolution must be {max_pixels // 1_000_000} megapixels or smaller.",
                )
            rgb = raw_image.postprocess(output_bps=8, no_auto_bright=no_auto_bright)
        return Image.fromarray(rgb).convert("RGB")
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=422,
            detail="RAW decoding failed. The file may be corrupt or unsupported.",
        ) from error


def process_object_removal(
    image_data: bytes,
    mask_data: bytes,
    extension: str,
) -> tuple[bytes, int, int]:
    try:
        import cv2
        import numpy as np
    except (ImportError, OSError) as error:
        raise HTTPException(
            status_code=503,
            detail="Object Removal requires OpenCV and NumPy in the Python environment running this API.",
        ) from error

    if extension in RAW_EXTENSIONS:
        with tempfile.TemporaryDirectory() as temp_dir:
            input_path = Path(temp_dir) / f"original_image{extension}"
            input_path.write_bytes(image_data)
            source = decode_raw_image(input_path, max_pixels=MAX_OBJECT_REMOVAL_PIXELS)
    else:
        try:
            with Image.open(BytesIO(image_data)) as uploaded_image:
                width, height = uploaded_image.size
                if width * height > MAX_OBJECT_REMOVAL_PIXELS:
                    raise HTTPException(
                        status_code=413,
                        detail="Image resolution must be 40 megapixels or smaller for Object Removal.",
                    )
                source = ImageOps.exif_transpose(uploaded_image).convert("RGB")
        except HTTPException:
            raise
        except Exception as error:
            raise HTTPException(
                status_code=422,
                detail="Original image is invalid or corrupt.",
            ) from error

    try:
        with Image.open(BytesIO(mask_data)) as uploaded_mask:
            if uploaded_mask.format != "PNG":
                raise HTTPException(status_code=400, detail="The removal mask must be a PNG image.")
            mask_width, mask_height = uploaded_mask.size
            if mask_width * mask_height > MAX_OBJECT_REMOVAL_PIXELS:
                raise HTTPException(
                    status_code=413,
                    detail="Removal mask dimensions exceed the 40-megapixel processing limit.",
                )
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=422,
            detail="Removal mask is invalid or corrupt. Generate a PNG mask and try again.",
        ) from error

    width, height = source.size
    if (mask_width, mask_height) != (width, height):
        raise HTTPException(
            status_code=422,
            detail=(
                f"Removal mask dimensions ({mask_width}x{mask_height}) do not match "
                f"the original image ({width}x{height})."
            ),
        )

    decoded_mask = cv2.imdecode(
        np.frombuffer(mask_data, dtype=np.uint8),
        cv2.IMREAD_UNCHANGED,
    )
    if decoded_mask is None:
        raise HTTPException(status_code=422, detail="Could not decode the PNG removal mask.")
    if decoded_mask.shape[:2] != (height, width):
        raise HTTPException(
            status_code=422,
            detail="Decoded removal mask dimensions do not match the original image.",
        )
    if decoded_mask.ndim == 2:
        mask_channel = decoded_mask
    elif decoded_mask.shape[2] == 4:
        mask_channel = decoded_mask[:, :, 3]
    elif decoded_mask.shape[2] == 3:
        mask_channel = cv2.cvtColor(decoded_mask, cv2.COLOR_BGR2GRAY)
    else:
        raise HTTPException(
            status_code=422,
            detail="Removal mask must be a grayscale, RGB, or RGBA PNG.",
        )

    binary_mask = np.where(mask_channel > 127, 255, 0).astype(np.uint8)
    if not np.any(binary_mask):
        raise HTTPException(
            status_code=400,
            detail="The removal mask is empty. Paint over the object before applying.",
        )

    binary_mask = cv2.dilate(
        binary_mask,
        np.ones((3, 3), dtype=np.uint8),
        iterations=1,
    )
    probe_scale = min(1.0, 1024.0 / max(width, height))
    probe_width = max(1, int(round(width * probe_scale)))
    probe_height = max(1, int(round(height * probe_scale)))
    if (probe_width, probe_height) == (width, height):
        radius_probe_mask = binary_mask
    else:
        radius_probe_mask = cv2.resize(
            binary_mask,
            (probe_width, probe_height),
            interpolation=cv2.INTER_AREA,
        )
        radius_probe_mask = np.where(
            radius_probe_mask > 0,
            255,
            0,
        ).astype(np.uint8)
    probe_selected = radius_probe_mask > 0
    if np.any(probe_selected):
        probe_distances = cv2.distanceTransform(radius_probe_mask, cv2.DIST_L2, 3)
        mask_depth = float(
            np.percentile(probe_distances[probe_selected], 75)
            * max(width / probe_width, height / probe_height)
        )
    else:
        mask_depth = 0.0
    dimension_radius = max(2, min(5, int(np.ceil(min(width, height) / 192.0))))
    mask_radius = max(2, min(5, int(np.ceil(mask_depth / 2.0))))
    inpaint_radius = float(min(dimension_radius, mask_radius))

    try:
        source_bgr = cv2.cvtColor(np.asarray(source), cv2.COLOR_RGB2BGR)
        result = cv2.inpaint(
            source_bgr,
            binary_mask,
            inpaint_radius,
            cv2.INPAINT_TELEA,
        )
        encoded, jpeg = cv2.imencode(
            ".jpg",
            result,
            [cv2.IMWRITE_JPEG_QUALITY, 95],
        )
        if not encoded:
            raise HTTPException(
                status_code=422,
                detail="OpenCV could not encode the removal result as a JPEG.",
            )
        return jpeg.tobytes(), width, height
    except HTTPException:
        raise
    except cv2.error as error:
        raise HTTPException(
            status_code=422,
            detail=(
                "OpenCV could not reconstruct this area. Try a tighter mask or a smaller image."
            ),
        ) from error
    except Exception as error:
        raise HTTPException(
            status_code=422,
            detail="Object Removal could not process this image and mask.",
        ) from error


@app.get("/api/health")
def health():
    return {
        "status": "online",
        "service": "PIXORA AI Image Processing",
        "mode": "local",
    }


@app.post("/api/raw-preview")
async def raw_preview(file: UploadFile = File(...)):
    try:
        filename = file.filename or ""
        extension = Path(filename).suffix.lower()
        if extension not in RAW_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail="Upload a supported RAW file (DNG, CR2, CR3, NEF, ARW, RAF, ORF, or RW2).",
            )

        content_type = (file.content_type or "").lower().split(";", 1)[0].strip()
        if (
            content_type
            and content_type != "application/octet-stream"
            and not content_type.startswith("image/")
        ):
            raise HTTPException(
                status_code=400,
                detail="RAW uploads must use application/octet-stream or an image MIME type.",
            )

        data = await file.read(MAX_RAW_UPLOAD_BYTES + 1)
        if not data:
            raise HTTPException(status_code=400, detail="Uploaded RAW file is empty.")
        if len(data) > MAX_RAW_UPLOAD_BYTES:
            raise HTTPException(
                status_code=413,
                detail="RAW file must be 60 MB or smaller.",
            )

        with tempfile.TemporaryDirectory() as temp_dir:
            input_path = Path(temp_dir) / f"original_image{extension}"
            input_path.write_bytes(data)

            preview = decode_raw_image(input_path, no_auto_bright=True)
            width, height = preview.size
            preview.thumbnail(
                (RAW_PREVIEW_MAX_DIMENSION, RAW_PREVIEW_MAX_DIMENSION),
                Image.Resampling.LANCZOS,
            )
            output = BytesIO()
            preview.save(output, format="JPEG", quality=90, optimize=True)
            output_bytes = output.getvalue()

        return StreamingResponse(
            BytesIO(output_bytes),
            media_type="image/jpeg",
            headers={
                "Cache-Control": "no-store",
                "X-Pixora-Width": str(width),
                "X-Pixora-Height": str(height),
            },
        )
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=422,
            detail="Could not create a preview from this RAW file.",
        ) from error
    finally:
        await file.close()


@app.post("/api/object-removal")
async def object_removal(
    file: UploadFile = File(...),
    mask: UploadFile = File(...),
):
    try:
        filename = file.filename or ""
        extension = Path(filename).suffix.lower()
        is_raw = extension in RAW_EXTENSIONS
        if not is_raw and extension not in STANDARD_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail="Upload a supported JPG, PNG, TIFF, WebP, or camera RAW image.",
            )

        content_type = (file.content_type or "").lower().split(";", 1)[0].strip()
        if is_raw:
            if (
                content_type
                and content_type != "application/octet-stream"
                and not content_type.startswith("image/")
            ):
                raise HTTPException(
                    status_code=400,
                    detail="RAW uploads must use application/octet-stream or an image MIME type.",
                )
            max_upload_bytes = MAX_RAW_UPLOAD_BYTES
        else:
            if not content_type.startswith("image/"):
                raise HTTPException(status_code=400, detail="Please upload a valid image.")
            max_upload_bytes = MAX_STANDARD_UPLOAD_BYTES

        mask_filename = mask.filename or ""
        mask_content_type = (mask.content_type or "").lower().split(";", 1)[0].strip()
        if Path(mask_filename).suffix.lower() != ".png" or mask_content_type != "image/png":
            raise HTTPException(
                status_code=400,
                detail="The removal mask must be uploaded as a PNG image.",
            )

        image_data = await file.read(max_upload_bytes + 1)
        if not image_data:
            raise HTTPException(status_code=400, detail="Uploaded original image is empty.")
        if len(image_data) > max_upload_bytes:
            limit_mb = max_upload_bytes // (1024 * 1024)
            file_type = "RAW image" if is_raw else "Image"
            raise HTTPException(
                status_code=413,
                detail=f"{file_type} must be {limit_mb} MB or smaller.",
            )

        mask_data = await mask.read(MAX_OBJECT_REMOVAL_MASK_BYTES + 1)
        if not mask_data:
            raise HTTPException(status_code=400, detail="Uploaded removal mask is empty.")
        if len(mask_data) > MAX_OBJECT_REMOVAL_MASK_BYTES:
            raise HTTPException(
                status_code=413,
                detail="Removal mask must be 60 MB or smaller.",
            )

        output_bytes, width, height = await run_in_threadpool(
            process_object_removal,
            image_data,
            mask_data,
            extension,
        )
        return StreamingResponse(
            BytesIO(output_bytes),
            media_type="image/jpeg",
            headers={
                "Cache-Control": "no-store",
                "X-Pixora-Width": str(width),
                "X-Pixora-Height": str(height),
            },
        )
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=422,
            detail="Object Removal failed while processing the original image and mask.",
        ) from error
    finally:
        try:
            await file.close()
        finally:
            await mask.close()


@app.post("/api/enhance")
async def enhance(file: UploadFile = File(...)):
    try:
        filename = file.filename or ""
        extension = Path(filename).suffix.lower()
        is_raw = extension in RAW_EXTENSIONS
        content_type = (file.content_type or "").lower().split(";", 1)[0].strip()

        if is_raw:
            if (
                content_type
                and content_type != "application/octet-stream"
                and not content_type.startswith("image/")
            ):
                raise HTTPException(
                    status_code=400,
                    detail="RAW uploads must use application/octet-stream or an image MIME type.",
                )
            max_upload_bytes = MAX_RAW_UPLOAD_BYTES
        else:
            if not content_type.startswith("image/"):
                raise HTTPException(status_code=400, detail="Please upload an image.")
            max_upload_bytes = MAX_STANDARD_UPLOAD_BYTES

        data = await file.read(max_upload_bytes + 1)

        if not data:
            raise HTTPException(status_code=400, detail="Uploaded image is empty.")

        if len(data) > max_upload_bytes:
            limit_mb = max_upload_bytes // (1024 * 1024)
            file_type = "RAW file" if is_raw else "Image"
            raise HTTPException(
                status_code=413,
                detail=f"{file_type} must be {limit_mb} MB or smaller.",
            )

        with tempfile.TemporaryDirectory() as temp_dir:
            input_path = Path(temp_dir) / f"original_image{extension if is_raw else ''}"
            output_path = Path(temp_dir) / "enhanced_image.jpg"
            input_path.write_bytes(data)

            if is_raw:
                decoded_path = Path(temp_dir) / "decoded_image.png"
                decode_raw_image(input_path).save(decoded_path, format="PNG")
                input_path = decoded_path
            else:
                try:
                    with Image.open(BytesIO(data)) as image:
                        image.verify()
                except Exception as error:
                    raise HTTPException(
                        status_code=422,
                        detail=f"Invalid or corrupt image: {error}",
                    ) from error

            result = enhance_image(
                input_path,
                output_path,
                brightness=1.10,
                contrast=1.12,
                color=1.08,
                sharpness=1.10,
            )

            if not output_path.exists():
                raise RuntimeError("Enhanced image was not created.")

            output_bytes = output_path.read_bytes()

        headers = {
            "X-Pixora-Status": result["status"],
            "X-Pixora-Width": str(result["width"]),
            "X-Pixora-Height": str(result["height"]),
        }

        return StreamingResponse(
            BytesIO(output_bytes),
            media_type="image/jpeg",
            headers=headers,
        )

    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=422,
            detail=f"Image processing failed: {error}",
        ) from error
    finally:
        await file.close()
