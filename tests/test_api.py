from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_split_lifecycle():
    # 1. Create split
    res = client.post(
        "/api/splits",
        json={
            "currency": "RM",
            "items": [
                {"name": "Nasi Lemak", "price_sen": 1200},
                {"name": "Shared Fries", "price_sen": 1000},
            ],
            "service_charge_sen": 220,
            "tax_sen": 132,
            "total_sen": 2552,
            "participants": [{"id": "me", "name": "Aisha"}],
        },
    )
    assert res.status_code == 200
    split = res.json()
    split_id = split["id"]

    # 2. Second person joins
    join_res = client.post(f"/api/splits/{split_id}/join", json={"name": "Danial"})
    assert join_res.status_code == 200
    danial_id = join_res.json()["participant"]["id"]

    # 3. Claim items
    r1 = client.post(
        f"/api/splits/{split_id}/claim",
        json={"participant_id": "me", "item_id": "item_1", "claimed": True},
    )
    assert r1.status_code == 200

    r2 = client.post(
        f"/api/splits/{split_id}/claim",
        json={"participant_id": "me", "item_id": "item_2", "claimed": True},
    )
    assert r2.status_code == 200

    r3 = client.post(
        f"/api/splits/{split_id}/claim",
        json={"participant_id": danial_id, "item_id": "item_2", "claimed": True},
    )
    assert r3.status_code == 200

    # 4. Summary
    sum_res = client.get(f"/api/splits/{split_id}/summary")
    assert sum_res.status_code == 200
    summary = sum_res.json()
    assert summary["unclaimed_count"] == 0
    assert sum(p["total_sen"] for p in summary["people"]) == 2552
    assert "Aisha" in summary["text_summary"]
    assert "Danial" in summary["text_summary"]


def test_scan_without_key_returns_422(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    res = client.post(
        "/api/scan",
        files={"file": ("receipt.jpg", b"fake-image-bytes", "image/jpeg")},
    )
    assert res.status_code == 422
    assert "detail" in res.json()
