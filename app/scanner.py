from __future__ import annotations

import base64
import io
import json
import os
import re
from typing import Any

import httpx

SCAN_PROMPT = """Extract all line items, service charge, tax (SST/GST/VAT), total, and currency from this receipt image.
Return ONLY valid JSON matching this exact schema (no markdown fences):
{
  "currency": "RM",
  "items": [{"name": "Item name", "price_sen": 1250}],
  "service_charge_sen": 0,
  "tax_sen": 0,
  "total_sen": 1250
}
Rules:
- All money values MUST be integer cents/sen (e.g. RM 12.50 -> 1250).
- If an item has quantity > 1 (e.g. "2x Teh Tarik 6.00"), split it into separate lines if helpful or use the line total.
- If service charge or tax is not printed, use 0.
- If the image is not a readable receipt, return {"error": "unreadable"}."""


class ScannerError(Exception):
    """Raised when receipt scanning fails or is unconfigured."""


def _resize_image_if_possible(data: bytes, content_type: str) -> tuple[bytes, str]:
    """Shrink oversized photos to keep vision API calls fast."""
    try:
        from PIL import Image  # type: ignore

        img = Image.open(io.BytesIO(data))
        if img.mode not in ("RGB", "L"):
            img = img.convert("RGB")
        max_dim = 1600
        if max(img.size) > max_dim:
            img.thumbnail((max_dim, max_dim))
        out = io.BytesIO()
        img.save(out, format="JPEG", quality=85, optimize=True)
        return out.getvalue(), "image/jpeg"
    except Exception:
        return data, content_type or "image/jpeg"


def _extract_json(text: str) -> dict[str, Any]:
    cleaned = text.strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    return json.loads(cleaned)


def _normalize_scan_result(raw: dict[str, Any]) -> dict[str, Any]:
    if raw.get("error"):
        raise ScannerError("Could not read receipt clearly. Please try another photo or enter items manually.")

    raw_items = raw.get("items") or []
    items = []
    for idx, it in enumerate(raw_items):
        name = str(it.get("name") or "").strip()
        price_sen = max(0, int(it.get("price_sen") or 0))
        if name or price_sen > 0:
            items.append({
                "id": f"item_{idx + 1}",
                "name": name or f"Item {idx + 1}",
                "price_sen": price_sen,
                "claimed_by": [],
            })

    if not items:
        raise ScannerError("No items found on the receipt. Please enter items manually.")

    return {
        "currency": str(raw.get("currency") or "RM").strip() or "RM",
        "items": items,
        "service_charge_sen": max(0, int(raw.get("service_charge_sen") or 0)),
        "tax_sen": max(0, int(raw.get("tax_sen") or 0)),
        "total_sen": max(0, int(raw.get("total_sen") or 0)),
    }


async def scan_receipt_image(data: bytes, content_type: str) -> dict[str, Any]:
    """Scan a receipt image using Gemini or OpenAI vision if configured."""
    if not data:
        raise ScannerError("Empty image file.")

    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    openai_key = os.getenv("OPENAI_API_KEY", "").strip()

    if not gemini_key and not openai_key:
        raise ScannerError("Receipt scanner API key not configured yet. Please enter items manually or try sample receipt.")

    img_bytes, mime = _resize_image_if_possible(data, content_type)
    b64 = base64.b64encode(img_bytes).decode("ascii")

    if gemini_key:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={gemini_key}"
        body = {
            "contents": [{
                "parts": [
                    {"text": SCAN_PROMPT},
                    {"inline_data": {"mime_type": mime, "data": b64}},
                ]
            }],
            "generationConfig": {"temperature": 0.1},
        }
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(url, json=body)
            resp.raise_for_status()
            text = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
            return _normalize_scan_result(_extract_json(text))

    # OpenAI fallback
    url = "https://api.openai.com/v1/chat/completions"
    body = {
        "model": "gpt-4o-mini",
        "temperature": 0.1,
        "messages": [{
            "role": "user",
            "content": [
                {"type": "text", "text": SCAN_PROMPT},
                {"type": "image_url", "image_url": {"url": f"data:{mime};base64,{b64}"}},
            ],
        }],
    }
    async with httpx.AsyncClient(timeout=25.0) as client:
        resp = await client.post(url, headers={"Authorization": f"Bearer {openai_key}"}, json=body)
        resp.raise_for_status()
        text = resp.json()["choices"][0]["message"]["content"]
        return _normalize_scan_result(_extract_json(text))
