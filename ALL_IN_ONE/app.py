from functools import wraps
import os
from pathlib import Path
import re
import shutil
import sqlite3
from uuid import uuid4

from flask import Flask, abort, jsonify, render_template, request, send_file, session
from werkzeug.middleware.proxy_fix import ProxyFix
from werkzeug.security import check_password_hash, generate_password_hash
from werkzeug.utils import secure_filename

from services.image_service import process_image
from services.pdf_service import process_pdf
from services.qr_service import text_to_qr

# ==========================================================================
# 1. Paths & App Configuration
# ==========================================================================
BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
OUTPUT_DIR = BASE_DIR / "processed"
INSTANCE_DIR = BASE_DIR / "instance"

for directory in (UPLOAD_DIR, OUTPUT_DIR, INSTANCE_DIR):
    directory.mkdir(exist_ok=True)

MAX_UPLOAD_BYTES = 25 * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png", ".webp", ".txt"}
PDF_ACTIONS = {
    "merge_pdf",
    "rotate_pdf",
    "pdf_to_jpg",
    "jpg_to_pdf",
    "split_pdf",
    "extract_text",
    "edit_pdf",
}
IMAGE_ACTIONS = {
    "compress_image",
    "convert_image",
    "resize_image",
    "rotate_image",
    "image_info",
}

app = Flask(__name__)
app.config.update(
    SECRET_KEY=os.getenv("FLASK_SECRET_KEY", "dev-only-change-this-secret"),
    MAX_CONTENT_LENGTH=MAX_UPLOAD_BYTES,
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=os.getenv("COOKIE_SECURE", "0") == "1",
)
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1)

DB_PATH = INSTANCE_DIR / "app.db"


# ==========================================================================
# 2. Database & Auth Helpers
# ==========================================================================
def get_db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with get_db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
            """
        )


init_db()


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not session.get("uid"):
            return jsonify(error="Please log in first."), 401
        return fn(*args, **kwargs)

    return wrapper


# ==========================================================================
# 3. Security Headers & Page Routes
# ==========================================================================
@app.after_request
def set_security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "script-src 'self' 'unsafe-inline'; "
        "img-src 'self' data:; "
        "connect-src 'self'"
    )
    return response


@app.get("/")
def index():
    return render_template("index.html")


@app.get("/health")
def health():
    return jsonify(ok=True)


# ==========================================================================
# 4. Auth API Routes
# ==========================================================================
@app.get("/api/status")
def status():
    return jsonify(
        guest=True,
        max_upload_mb=25,
        tools=[
            "merge_pdf",
            "rotate_pdf",
            "pdf_to_jpg",
            "jpg_to_pdf",
            "edit_pdf",
            "text_to_qr",
            "pdf_to_qr",
            "compress_image",
            "convert_image",
            "resize_image",
        ],
    )


@app.post("/api/register")
def register():
    payload = request.get_json(silent=True) or {}
    email = (payload.get("email") or "").strip().lower()
    password = payload.get("password") or ""

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return jsonify(error="Enter a valid email."), 400
    if len(password) < 10:
        return jsonify(error="Use at least 10 characters for the password."), 400

    try:
        with get_db() as conn:
            conn.execute(
                "INSERT INTO users (email, password_hash) VALUES (?, ?)",
                (email, generate_password_hash(password)),
            )
    except sqlite3.IntegrityError:
        return jsonify(error="An account with this email already exists."), 409

    return jsonify(ok=True)


@app.post("/api/login")
def login():
    payload = request.get_json(silent=True) or {}
    email = str(payload.get("email", "")).lower().strip()
    password = payload.get("password") or ""

    with get_db() as conn:
        user = conn.execute(
            "SELECT * FROM users WHERE email = ?",
            (email,),
        ).fetchone()

    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify(error="Email or password is incorrect."), 401

    session.clear()
    session["uid"] = user["id"]
    return jsonify(ok=True)


@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify(ok=True)


# ==========================================================================
# 5. Tool Processing & File Download Routes
# ==========================================================================
def _save_uploaded_files(files_in) -> list[tuple[Path, str]]:
    saved: list[tuple[Path, str]] = []
    try:
        for uploaded in files_in:
            safe_name = secure_filename(uploaded.filename or "")
            ext = Path(safe_name).suffix.lower()
            if ext not in ALLOWED_EXTENSIONS:
                raise ValueError(f"Unsupported file type: {ext or 'unknown'}")

            temp_path = UPLOAD_DIR / f"{uuid4().hex}{ext}"
            uploaded.save(temp_path)

            if temp_path.stat().st_size > MAX_UPLOAD_BYTES:
                temp_path.unlink(missing_ok=True)
                raise OverflowError("File exceeds 25 MB.")

            saved.append((temp_path, safe_name))
        return saved
    except Exception:
        for path, _ in saved:
            path.unlink(missing_ok=True)
        raise


@app.post("/api/tool")
def tool():
    action = request.form.get("action", "")

    if action == "text_to_qr":
        try:
            out_path = text_to_qr(request.form.get("qr_text", ""))
            return jsonify(
                ok=True,
                download=f"/download/{out_path.name}",
                filename=out_path.name,
            )
        except ValueError as err:
            return jsonify(error=str(err)), 400

    files_in = request.files.getlist("files")
    if not files_in or all(not f.filename for f in files_in):
        return jsonify(error="Choose at least one file."), 400

    saved: list[tuple[Path, str]] = []
    try:
        saved = _save_uploaded_files(files_in)
        file_paths = [path for path, _ in saved]

        if action == "pdf_to_qr":
            if len(saved) != 1 or saved[0][0].suffix.lower() != ".pdf":
                return jsonify(error="Select one PDF file."), 400
            stored_pdf = OUTPUT_DIR / f"{uuid4().hex}.pdf"
            shutil.copyfile(saved[0][0], stored_pdf)
            public_root = (os.getenv("PUBLIC_BASE_URL") or request.url_root).rstrip("/")
            result = text_to_qr(f"{public_root}/download/{stored_pdf.name}")
        elif action in PDF_ACTIONS:
            result = process_pdf(action, file_paths, request.form)
        elif action in IMAGE_ACTIONS:
            result = process_image(action, file_paths[0], request.form)
        else:
            return jsonify(error="This tool is not implemented in this starter build."), 501

        if isinstance(result, dict) and result.get("info"):
            return jsonify(ok=True, info=result["info"])

        out_path = Path(result)
        if not out_path.exists():
            raise RuntimeError("Processor did not create an output file.")

        return jsonify(
            ok=True,
            download=f"/download/{out_path.name}",
            filename=out_path.name,
        )
    except OverflowError as err:
        return jsonify(error=str(err)), 413
    except ValueError as err:
        return jsonify(error=str(err)), 400
    except Exception as err:
        app.logger.exception("Tool processing failed")
        message = str(err) if app.debug else "Processing failed. Check the file and try again."
        return jsonify(error=message), 400
    finally:
        for path, _ in saved:
            path.unlink(missing_ok=True)


@app.get("/download/<token>")
def download(token):
    if not re.fullmatch(r"[a-f0-9]{32}\.(pdf|jpg|png|webp|zip|txt)", token):
        abort(404)

    file_path = OUTPUT_DIR / token
    if not file_path.is_file():
        abort(404)

    return send_file(file_path, as_attachment=True, download_name=token)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=os.getenv("FLASK_DEBUG") == "1")