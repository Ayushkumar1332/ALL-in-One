from pathlib import Path
from uuid import uuid4
import qrcode

OUT = Path(__file__).resolve().parents[1] / "processed"
OUT.mkdir(exist_ok=True)

def text_to_qr(text: str) -> Path:
    text = (text or "").strip()
    if not text or len(text) > 4000:
        raise ValueError("Enter text or a URL (maximum 4,000 characters).")
    image = qrcode.QRCode(version=None, error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=10, border=4)
    image.add_data(text)
    image.make(fit=True)
    path = OUT / (uuid4().hex + ".png")
    image.make_image(fill_color="black", back_color="white").save(path)
    return path
