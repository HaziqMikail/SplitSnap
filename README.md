# SplitSnap

**Snap a receipt, share one link, everyone taps what they ate, and tax and service charge are split fairly. No sign-up, no install.**

Built for **Merry Shipmas** (12–19 Dec 2026).

---

## Features

- **No sign-up, no install:** One shared link (or QR code) is the whole product.
- **Receipt scan + editable review:** Upload/snap a receipt photo (`POST /api/scan` via Gemini or OpenAI Vision) or enter items manually, then fix any item, price, service charge, or SST before sharing.
- **Tap-to-claim & shared dishes:** Everyone enters their name (persisted in `localStorage`) and taps the items they ate. Shared dishes split equally.
- **Fair tax & service charge:** Service charge and tax (SST) are split proportionally to what each person ordered, computed in **integer sen** with **largest-remainder rounding** so totals always add up.
- **Per-person DuitNow QR & PayPal.me:** The host can optionally upload their DuitNow QR (parsed in-browser via `jsQR`) or paste a `paypal.me` link. SplitSnap generates an exact-amount EMVCo QR code (with recalculated Tag `54` & CRC-16 Tag `63`) for each person on the Results screen.
- **Copyable WhatsApp summary:** One tap copies a clean breakdown to paste into group chats.

> **Disclaimer:** SplitSnap does not process payments. It only generates payment QRs/links with each person's calculated share. Always verify the payee name in your banking app before confirming.

---

## Tech Stack

- **Frontend:** React (Vite) + Tailwind CSS (`frontend/`)
- **Backend:** Python + FastAPI (`app/`)
- **Session Storage:** Upstash Redis REST API with 24-hour TTL (`app/storage.py`), automatic in-memory fallback for local development
- **Hosting:** Vercel (`vercel.json` routes `/api/*` and `/health` to FastAPI and serves the Vite build)
- **Tests:** `pytest` (`tests/`)

---

## Project Structure

```text
├── api/
│   └── index.py               # Vercel FastAPI entrypoint
├── app/
│   ├── main.py                # FastAPI routes (/api/scan, /api/splits/*, /health)
│   ├── scanner.py             # Image resize + Gemini/OpenAI receipt extraction
│   ├── split_math.py          # Integer-sen proportional split + largest-remainder rounding
│   └── storage.py             # Upstash Redis (24h TTL) + local in-memory fallback
├── frontend/
│   ├── src/
│   │   ├── App.jsx            # View flow + URL ?split=ID handling
│   │   ├── components/        # HomeView, ReviewView, ShareView, ClaimView, ResultsView
│   │   └── lib/
│   │       ├── api.js         # FastAPI client
│   │       ├── emvcoQr.js     # EMVCo/DuitNow TLV parser, CRC-16, PayPal.me formatter
│   │       └── splitMath.js   # Client-side integer-sen split math
│   └── package.json
├── tests/
│   ├── test_api.py
│   └── test_split_math.py
├── requirements.txt
└── vercel.json
```

---

## Running Locally

### Option A: Docker (easiest)

```bash
docker compose up --build
```

Open `http://localhost:8000` (serves both the React frontend and FastAPI backend).

### Option B: Manual (Backend + Frontend)

### 1. Backend (FastAPI)

```bash
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` (Vite proxies `/api/*` and `/health` to `http://127.0.0.1:8000`).

### 3. Run Tests

```bash
python -m pytest -v
```

---

## Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` | On Vercel | Upstash Redis REST credentials for 24h split persistence (uses in-memory fallback locally when unset) |
| `GEMINI_API_KEY` or `OPENAI_API_KEY` | For receipt OCR | Enables `POST /api/scan` receipt extraction |
| `MS_INGEST_KEY` | Hackathon | Merry Shipmas user tracking key |


