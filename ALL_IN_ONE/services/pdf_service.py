from pathlib import Path
from uuid import uuid4
import zipfile

import fitz
from PIL import Image
from pypdf import PdfReader, PdfWriter

PROCESSED_DIR = Path(__file__).resolve().parents[1] / "processed"
PROCESSED_DIR.mkdir(exist_ok=True)

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
VALID_ROTATIONS = (90, 180, 270)
MAX_PDF_TO_JPG_PAGES = 20


def _new_output_path(extension: str) -> Path:
    return PROCESSED_DIR / f"{uuid4().hex}{extension}"


def _require_single_file(paths: list[Path], message: str = "Select one PDF file.") -> Path:
    if len(paths) != 1:
        raise ValueError(message)
    return paths[0]


def _edit_pdf(paths: list[Path], form: dict) -> Path:
    source = _require_single_file(paths, "Select one PDF file.")
    text = (form.get("edit_text") or "").strip()
    if not text:
        raise ValueError("Enter the text you want to add to the PDF.")

    doc = fitz.open(source)
    try:
        page_index = int(form.get("page", "1")) - 1
        if page_index < 0 or page_index >= len(doc):
            raise ValueError("Selected page is outside this PDF.")

        page = doc[page_index]
        x = max(20.0, min(float(form.get("x", "72")), page.rect.width - 30.0))
        y = max(30.0, min(float(form.get("y", "100")), page.rect.height - 20.0))
        fontsize = max(8, min(36, int(form.get("fontsize", "14"))))

        page.insert_text(
            (x, y),
            text,
            fontsize=fontsize,
            color=(0.12, 0.12, 0.2),
            overlay=True,
        )

        dest = _new_output_path(".pdf")
        doc.save(dest)
        return dest
    finally:
        doc.close()


def _merge_pdf(paths: list[Path]) -> Path:
    if len(paths) < 2:
        raise ValueError("Select at least two PDF files to merge.")

    writer = PdfWriter()
    for path in paths:
        if path.suffix.lower() != ".pdf":
            raise ValueError("All files must be PDFs.")
        writer.append(str(path))

    dest = _new_output_path(".pdf")
    with open(dest, "wb") as out_file:
        writer.write(out_file)
    return dest


def _rotate_pdf(paths: list[Path], form: dict) -> Path:
    source = _require_single_file(paths, "Select one PDF.")
    angle = int(form.get("angle", "90"))
    if angle not in VALID_ROTATIONS:
        raise ValueError("Rotation must be 90, 180 or 270 degrees.")

    doc = fitz.open(source)
    try:
        for page in doc:
            page.set_rotation((page.rotation + angle) % 360)

        dest = _new_output_path(".pdf")
        doc.save(dest)
        return dest
    finally:
        doc.close()


def _split_pdf(paths: list[Path], form: dict) -> Path:
    source = _require_single_file(paths, "Select one PDF.")
    reader = PdfReader(str(source))
    raw_pages = (form.get("pages", "1") or "1").split(",")

    writer = PdfWriter()
    for raw_page in raw_pages:
        page_index = int(raw_page.strip()) - 1
        if page_index < 0 or page_index >= len(reader.pages):
            raise ValueError(f"Page {raw_page} is out of range.")
        writer.add_page(reader.pages[page_index])

    dest = _new_output_path(".pdf")
    with open(dest, "wb") as out_file:
        writer.write(out_file)
    return dest


def _extract_text(paths: list[Path]) -> Path:
    source = _require_single_file(paths, "Select one PDF.")
    doc = fitz.open(source)
    try:
        text = "\n\n".join(page.get_text() for page in doc)
    finally:
        doc.close()

    txt_path = _new_output_path(".txt")
    txt_path.write_text(text, encoding="utf-8")
    return txt_path


def _pdf_to_jpg(paths: list[Path]) -> Path:
    source = _require_single_file(paths, "Select one PDF.")
    doc = fitz.open(source)
    try:
        if len(doc) > MAX_PDF_TO_JPG_PAGES:
            raise ValueError(
                f"PDF-to-JPG is limited to {MAX_PDF_TO_JPG_PAGES} pages per request."
            )

        scale_matrix = fitz.Matrix(1.5, 1.5)
        image_paths: list[Path] = []

        for page in doc:
            pix = page.get_pixmap(matrix=scale_matrix, alpha=False)
            image = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
            jpg_path = _new_output_path(".jpg")
            image.save(jpg_path, quality=88)
            image_paths.append(jpg_path)
    finally:
        doc.close()

    if len(image_paths) == 1:
        return image_paths[0]

    zip_path = _new_output_path(".zip")
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as archive:
        for index, img_path in enumerate(image_paths, start=1):
            archive.write(img_path, f"page-{index}.jpg")
            img_path.unlink(missing_ok=True)

    return zip_path


def _jpg_to_pdf(paths: list[Path]) -> Path:
    images: list[Image.Image] = []
    try:
        for path in paths:
            if path.suffix.lower() not in IMAGE_EXTENSIONS:
                raise ValueError("Select image files.")
            with Image.open(path) as opened:
                images.append(opened.convert("RGB"))

        if not images:
            raise ValueError("No images selected.")

        dest = _new_output_path(".pdf")
        images[0].save(dest, save_all=True, append_images=images[1:])
        return dest
    finally:
        for img in images:
            img.close()


def process_pdf(action: str, paths: list[Path], form: dict) -> Path:
    if action == "edit_pdf":
        return _edit_pdf(paths, form)
    if action == "merge_pdf":
        return _merge_pdf(paths)
    if action == "rotate_pdf":
        return _rotate_pdf(paths, form)
    if action == "split_pdf":
        return _split_pdf(paths, form)
    if action == "extract_text":
        return _extract_text(paths)
    if action == "pdf_to_jpg":
        return _pdf_to_jpg(paths)
    if action == "jpg_to_pdf":
        return _jpg_to_pdf(paths)
    raise ValueError("Unsupported PDF action.")