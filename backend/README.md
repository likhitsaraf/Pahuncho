# Pahuncho backend

New backend foundation: **Python + FastAPI + Neon PostgreSQL**, intended for deployment on Render.

> The legacy `server.py` and `requirements.txt.txt` in this folder belong to an older Gramin Go/MongoDB prototype. The new Pahuncho service starts from `app/main.py`; do not use the legacy entry point for deployment.

## Local setup

1. Create a virtual environment and install dependencies:

   ```bash
   cd backend
   python -m venv .venv
   # Windows: .venv\Scripts\activate
   # macOS/Linux: source .venv/bin/activate
   pip install -r requirements.txt
   ```

2. Copy `.env.example` to `.env` and set a Neon PostgreSQL connection string in `DATABASE_URL`. Use the pooled Neon URL for normal API traffic. Keep credentials out of Git.

3. Start the API:

   ```bash
   uvicorn app.main:app --reload
   ```

4. Open `/docs` for the OpenAPI document, `/health` for process health, and `/ready` for database readiness.

## Deployment on Render

- Runtime: Python
- Root directory: `backend`
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Add secrets/environment values in Render Environment, not in source control.
- Set `DATABASE_URL` to the Neon pooled connection string.

## Business rules locked for initial implementation

- Driver subscription: ₹165 paid upfront for a fixed 30-day period.
- A subscription remains active for the full 30 days regardless of online/offline usage.
- Active subscription permits unlimited eligible rides.
- No per-ride percentage commission.
- No weekly cash-fee collection or weekly driver settlement workflow.
- Peak-hour/evening/demand-based pricing is explicitly out of scope until separately approved.
- Private and shared E-rickshaw modes are both in scope.
- Car and bike remain disabled/future categories until enabled by an administrator.

Payment gateway, SMS OTP provider, maps provider, and production secrets are not configured yet. Do not simulate successful money collection or OTP delivery in production.
