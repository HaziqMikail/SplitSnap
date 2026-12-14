from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse

STATIC_DIR = Path(__file__).resolve().parent / "static"

app = FastAPI(title="SplitSnap", version="0.1.0")


@app.get("/health")
def health() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "ok"}


@app.get("/")
def index() -> FileResponse:
    """Serve the mobile-first SplitSnap landing page."""
    return FileResponse(STATIC_DIR / "index.html")
