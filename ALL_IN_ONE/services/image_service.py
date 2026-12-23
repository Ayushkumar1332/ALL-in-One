from pathlib import Path
from uuid import uuid4

from PIL import Image

PROCESSED_DIR = Path(__file__).resolve().parents[1] / "processed"
PROCESSED_DIR.mkdir(exist_ok=True)

MAX_PIXELS = 40_000_000
MAX_DIMENSION = 8000
FORMAT_EXTENSIONS = {
    "JPEG": ".jpg",
    "PNG": ".png",
    "WEBP": ".webp",
}


def _new_output_path(extension: str) -> Path:
    return PROCESSED_DIR / f"{uuid4().hex}{extension}"


def _ensure_jpeg_mode(image: Image.Image) -> Image.Image:
    if image.mode not in ("RGB", "L"):
        return image.convert("RGB")
    return image


def _resize_image(image: Image.Image, form: dict) -> Image.Image:
    width = int(form.get("width", image.width))
    height = int(form.get("height", image.height))
    if not (1 <= width <= MAX_DIMENSION and 1 <= height <= MAX_DIMENSION):
        raise ValueError(f"Dimensions must be between 1 and {MAX_DIMENSION}.")
    return image.resize((width, height), Image.Resampling.LANCZOS)


def _rotate_image(image: Image.Image, form: dict) -> Image.Image:
    angle = int(form.get("angle", "90"))
    return image.rotate(-angle, expand=True)


def _compress_image(image: Image.Image, form: dict) -> Path:
    quality = max(20, min(95, int(form.get("quality", "75"))))
    prepared = _ensure_jpeg_mode(image)
    out_path = _new_output_path(".jpg")
    prepared.save(out_path, "JPEG", quality=quality, optimize=True)
    return out_path


def _convert_image(image: Image.Image, form: dict) -> Path:
    fmt = (form.get("format") or "PNG").upper()
    if fmt not in FORMAT_EXTENSIONS:
        raise ValueError("Choose PNG, JPEG or WEBP.")

    prepared = _ensure_jpeg_mode(image) if fmt == "JPEG" else image
    out_path = _new_output_path(FORMAT_EXTENSIONS[fmt])
    prepared.save(out_path, fmt, quality=90)
    return out_path


def process_image(action: str, path: Path, form: dict):
    with Image.open(path) as image:
        if image.width * image.height > MAX_PIXELS:
            raise ValueError("Image dimensions are too large.")

        if action == "image_info":
            return {
                "info": {
                    "width": image.width,
                    "height": image.height,
                    "format": image.format,
                    "mode": image.mode,
                }
            }

        if action == "resize_image":
            updated = _resize_image(image, form)
        elif action == "rotate_image":
            updated = _rotate_image(image, form)
        elif action == "compress_image":
            return _compress_image(image, form)
        elif action == "convert_image":
            return _convert_image(image, form)
        else:
            updated = image

        out_path = _new_output_path(".png")
        updated.save(out_path, "PNG")
        return out_path