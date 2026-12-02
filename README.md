# Crave Club — 3D Menu & Order

A QR-table ordering site for a cafe: customers swipe a 3D menu, add items to the cart and place an order.
The only payment mode is **Pay at counter**. After an order is placed, a pop-up asks the customer to
"Please pay first on counter to confirm order". The owner dashboard (`/owner`, PIN protected) shows live orders.
The owner marks each order **Payment received**, then moves it through Preparing → Ready → Completed.
The dashboard also has a menu manager and printable table QR cards.

## Stack
- `frontend/` — React 19 + Vite + TypeScript + Tailwind v4 + shadcn/ui
- `backend/` — FastAPI + MongoDB (motor)

## Run locally
Requirements: Node 20+, Yarn 1, Python 3.11, MongoDB running on `localhost:27017`.

```bash
# backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # edit values if needed
uvicorn server:app --reload --port 8001
```

```bash
# frontend (new terminal)
cd frontend
yarn install
yarn dev                        # http://localhost:3000, /api is proxied to :8001
```

The menu (21 items and their photos in `backend/assets/`) is added to the database automatically on first start.

## Owner dashboard
Open `/owner`. Default PIN: `1206`. Change it right away under **Tables & QR → Change owner PIN**.
The new PIN is stored hashed in the database.
