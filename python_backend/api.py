from io import BytesIO
from pathlib import Path
import tempfile

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from PIL import Image

from python_backend.image_processor import enhance_image

RAW_EXTENSIONS = {".dng", ".cr2", ".cr3", ".nef", ".arw", ".raf", ".orf", ".rw2"}
MAX_STANDARD_UPLOAD_BYTES = 20 * 1024 * 1024
MAX_RAW_UPLOAD_BYTES = 60 * 1024 * 1024
MAX_RAW_PIXELS = 100_000_000
RAW_PREVIEW_MAX_DIMENSION = 2560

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


def decode_raw_image(input_path: Path, no_auto_bright: bool = False) -> Image.Image:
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
            if sizes.width * sizes.height > MAX_RAW_PIXELS:
                raise HTTPException(
                    status_code=413,
                    detail="RAW image resolution must be 100 megapixels or smaller.",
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
