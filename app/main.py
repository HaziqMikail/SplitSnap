from fastapi import FastAPI

app = FastAPI(title="SplitSnap API", version="0.1.0")


@app.get("/health")
@app.get("/api/health")
def health() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "ok"}
