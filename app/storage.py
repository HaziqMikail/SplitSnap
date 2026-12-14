from __future__ import annotations

import json
import os
from typing import Any

import httpx

SPLIT_TTL_SECONDS = 86400  # 24 hours (session-only)
_MEMORY_STORE: dict[str, dict[str, Any]] = {}


def _redis_config() -> tuple[str, str] | None:
    url = (os.getenv("KV_REST_API_URL") or os.getenv("UPSTASH_REDIS_REST_URL") or "").strip().rstrip("/")
    token = (os.getenv("KV_REST_API_TOKEN") or os.getenv("UPSTASH_REDIS_REST_TOKEN") or "").strip()
    if url and token:
        return url, token
    return None


def _key(split_id: str) -> str:
    return f"splitsnap:split:{split_id}"


async def save_split(split: dict[str, Any]) -> None:
    """Persist a split with a 24h TTL in Upstash Redis, or in memory locally."""
    split_id = split["id"]
    cfg = _redis_config()
    if not cfg:
        _MEMORY_STORE[split_id] = split
        return

    url, token = cfg
    payload = json.dumps(split)
    async with httpx.AsyncClient(timeout=5.0) as client:
        resp = await client.post(
            url,
            headers={"Authorization": f"Bearer {token}"},
            json=["SET", _key(split_id), payload, "EX", SPLIT_TTL_SECONDS],
        )
        resp.raise_for_status()


async def load_split(split_id: str) -> dict[str, Any] | None:
    """Load a split by ID from Upstash Redis, or from memory locally."""
    cfg = _redis_config()
    if not cfg:
        return _MEMORY_STORE.get(split_id)

    url, token = cfg
    async with httpx.AsyncClient(timeout=5.0) as client:
        resp = await client.post(
            url,
            headers={"Authorization": f"Bearer {token}"},
            json=["GET", _key(split_id)],
        )
        resp.raise_for_status()
        raw = resp.json().get("result")
        if not raw:
            return None
        return json.loads(raw)
