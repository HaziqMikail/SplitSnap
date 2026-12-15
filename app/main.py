from __future__ import annotations

import secrets
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app.scanner import ScannerError, scan_receipt_image
from app.split_math import compute_split_summary
from app.storage import load_split, save_split

app = FastAPI(title="SplitSnap API", version="0.2.0")


class ItemIn(BaseModel):
    id: str | None = None
    name: str
    price_sen: int = Field(ge=0)
    claimed_by: list[str] = Field(default_factory=list)


class ParticipantIn(BaseModel):
    id: str | None = None
    name: str


class CreateSplitIn(BaseModel):
    currency: str = "RM"
    items: list[ItemIn] = Field(min_length=1)
    service_charge_sen: int = Field(default=0, ge=0)
    tax_sen: int = Field(default=0, ge=0)
    total_sen: int = Field(default=0, ge=0)
    participants: list[ParticipantIn] = Field(default_factory=list)
    payment_qr_raw: str = ""
    payee_name: str = ""
    payment_link: str = ""


class JoinSplitIn(BaseModel):
    name: str = Field(min_length=1, max_length=60)


class ClaimItemIn(BaseModel):
    participant_id: str
    item_id: str
    claimed: bool


@app.get("/health")
@app.get("/api/health")
def health() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "ok"}


@app.post("/api/scan")
async def scan_receipt(file: UploadFile = File(...)) -> dict[str, Any]:
    """Extract receipt items, charges, and total from an uploaded image."""
    data = await file.read()
    try:
        return await scan_receipt_image(data, file.content_type or "image/jpeg")
    except ScannerError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Receipt scan failed. Please try again or enter items manually.") from exc


@app.post("/api/splits")
async def create_split(body: CreateSplitIn) -> dict[str, Any]:
    """Create a new shareable bill split."""
    split_id = secrets.token_urlsafe(6)
    participants = [
        {"id": p.id or f"p_{secrets.token_hex(4)}", "name": p.name.strip() or "Guest"}
        for p in body.participants
    ]
    if not participants:
        participants = [{"id": f"p_{secrets.token_hex(4)}", "name": "Host"}]

    items = [
        {
            "id": it.id or f"item_{idx + 1}",
            "name": it.name.strip() or f"Item {idx + 1}",
            "price_sen": it.price_sen,
            "claimed_by": list(it.claimed_by),
        }
        for idx, it in enumerate(body.items)
    ]

    split = {
        "id": split_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "currency": body.currency.strip() or "RM",
        "items": items,
        "service_charge_sen": body.service_charge_sen,
        "tax_sen": body.tax_sen,
        "total_sen": body.total_sen,
        "participants": participants,
        "payment_qr_raw": body.payment_qr_raw.strip(),
        "payee_name": body.payee_name.strip(),
        "payment_link": body.payment_link.strip(),
    }
    await save_split(split)
    return split


@app.get("/api/splits/{split_id}")
async def get_split(split_id: str) -> dict[str, Any]:
    """Fetch a split by its share ID."""
    split = await load_split(split_id)
    if not split:
        raise HTTPException(status_code=404, detail="Split not found or expired.")
    return split


@app.post("/api/splits/{split_id}/join")
async def join_split(split_id: str, body: JoinSplitIn) -> dict[str, Any]:
    """Join an existing split as a new participant."""
    split = await load_split(split_id)
    if not split:
        raise HTTPException(status_code=404, detail="Split not found or expired.")

    participant = {"id": f"p_{secrets.token_hex(4)}", "name": body.name.strip()}
    split["participants"].append(participant)
    await save_split(split)
    return {"participant": participant, "split": split}


@app.post("/api/splits/{split_id}/claim")
async def claim_item(split_id: str, body: ClaimItemIn) -> dict[str, Any]:
    """Claim or unclaim a dish for a participant."""
    split = await load_split(split_id)
    if not split:
        raise HTTPException(status_code=404, detail="Split not found or expired.")

    if not any(p["id"] == body.participant_id for p in split["participants"]):
        raise HTTPException(status_code=404, detail="Participant not found.")

    target = next((it for it in split["items"] if it["id"] == body.item_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Item not found.")

    claimed_by = list(target.get("claimed_by", []))
    if body.claimed and body.participant_id not in claimed_by:
        claimed_by.append(body.participant_id)
    elif not body.claimed and body.participant_id in claimed_by:
        claimed_by.remove(body.participant_id)

    target["claimed_by"] = claimed_by
    await save_split(split)
    return split


@app.get("/api/splits/{split_id}/summary")
async def get_split_summary(split_id: str) -> dict[str, Any]:
    """Compute per-person totals and plain-text WhatsApp summary."""
    split = await load_split(split_id)
    if not split:
        raise HTTPException(status_code=404, detail="Split not found or expired.")

    summary = compute_split_summary(split)
    currency = split.get("currency", "RM")
    lines = ["SplitSnap Bill Summary"]
    for p in summary["people"]:
        lines.append(f"- {p['name']}: {currency} {p['total_sen'] / 100:.2f}")
    if summary["unclaimed_count"] > 0:
        lines.append(f"(Unclaimed: {currency} {summary['unclaimed_sen'] / 100:.2f})")

    return {**summary, "text_summary": "\n".join(lines)}


FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if FRONTEND_DIST.is_dir():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/")
    def serve_frontend() -> FileResponse:
        """Serve the built React app when running standalone or in Docker."""
        return FileResponse(FRONTEND_DIST / "index.html")
