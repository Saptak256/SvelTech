# core/utils.py
import requests
from config.settings import REQUEST_TIMEOUT

def download_image_bytes(url_or_path):
    """
    Download image from HTTP or return bytes from local path.
    Raises ValueError when argument is None or can't be read.
    """
    if url_or_path is None:
        raise ValueError("No image URL or path provided.")
    if str(url_or_path).startswith("http"):
        r = requests.get(url_or_path, timeout=REQUEST_TIMEOUT)
        r.raise_for_status()
        return r.content
    with open(url_or_path, "rb") as f:
        return f.read()
