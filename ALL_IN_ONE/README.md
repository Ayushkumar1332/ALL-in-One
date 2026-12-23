# ALL IN ONE — Everyday Tools Workspace

A Flask + vanilla JavaScript utility website. AI features have been removed. The project includes PDF utilities, image utilities, QR code generation, browser voice recognition, calculators and developer helpers.

## Included tools

- **PDF:** merge, add text to a selected page, rotate, split selected pages, PDF to JPG, JPG/PNG/WEBP to PDF, extract selectable text.
- **QR:** text or URL to QR image; PDF to QR download link.
- **Images:** compress, convert, resize and inspect image information.
- **Other:** age, EMI and percentage calculators; JSON formatter; Base64 encode/decode; password generator.
- **Voice:** voice search and voice typing in supported browsers (English India, Hindi and English US).
- Responsive layout, dark mode, unique tool icons, animated tool cards, usage guides and website About section.

## Windows setup

1. Install Python 3.11+ and extract this ZIP.
2. Open the `ALL_IN_ONE` folder in VS Code.
3. Run `run.bat`, or use:

   ```powershell
   py -3 -m venv .venv
   .venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   python app.py
   ```
4. Open http://127.0.0.1:5000

## QR details

- **Text to QR** stores the exact text or URL inside a QR image.
- **PDF to QR** copies the uploaded PDF to the generated-output folder and makes a QR code for its download route. For a QR code to work for other people/devices, deploy this app at a public HTTPS address and set `PUBLIC_BASE_URL=https://your-domain.example` in the environment. A localhost URL is only reachable from the same machine.

## PDF editing scope

“Edit PDF · Add text” places new text on a selected page and saves a new PDF. It does not edit or erase existing text, rearrange elements, or provide full Acrobat-style editing. Coordinates are PDF points; the UI includes page, X/Y position and font size fields.

## Voice troubleshooting

Voice recognition is provided by the browser's Web Speech API. It requires microphone permission and a browser/device that supports speech recognition; Chrome or Edge are recommended. If voice recognition is unavailable, use the search field or type directly. The app stops recognition when the dialog closes and reports common permission/no-speech errors.

## File handling and deployment notes

- Upload limit: 25 MB per file. Uploads are stored with random names and temporary inputs are deleted after processing.
- Processed outputs remain in `processed/` for download. Add scheduled cleanup for a public deployment.
- Avoid uploading sensitive documents. Add CSRF protection, rate limiting, malware scanning, quotas, HTTPS, strong `FLASK_SECRET_KEY`, and an output expiry job before production use.
- `PUBLIC_BASE_URL` must be set for shareable PDF QR codes on a hosted deployment.

## Tests

Run `pytest -q`. Basic health and validation tests are included. Test the PDF and QR workflows with non-sensitive sample files before deployment.
