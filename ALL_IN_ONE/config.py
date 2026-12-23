import os
from dotenv import load_dotenv
load_dotenv()
MAX_CONTENT_LENGTH = 25 * 1024 * 1024
PUBLIC_BASE_URL = os.getenv("PUBLIC_BASE_URL", "").rstrip("/")
