# Pahuncho backend

New backend foundation: **Python + FastAPI + Neon PostgreSQL**, intended for deployment on Render.

> The legacy `server.py` and `requirements.txt.txt` in this folder belong to an older Gramin Go/MongoDB prototype. The new Pahuncho service starts from `app/main.py`; do not use the legacy entry point for deployment.

## Local setup

1. Create a virtual environment and install dependencies:

   ```bash
   cd backend
   python -m venv .venv
   # Windows: .venv\\Scripts\\activate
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

## Current implementation status

- [x] FastAPI application and health/readiness endpoints.
- [x] Async SQLAlchemy database connection configuration.
- [x] Initial PostgreSQL schema as a version-controlled SQL migration file (not applied to Neon).
- [x] Basic health endpoint tests and GitHub Actions workflow.
- [x] Authentication API foundation, refresh sessions, and profile APIs (production SMS delivery remains deferred).
- [x] Vehicle catalog and service-area checks. Fare estimates and ride booking remain pending.
- [ ] Driver registration, document uploads, KYC review, availability, and ride lifecycle.
- [ ] Subscription checkout/verification and online ride payment webhooks.
- [ ] Real-time ride and driver-location WebSocket channels.
- [ ] Admin APIs, promotions, receipts, support, and reporting.

## Frontend contract audit notes

The frontend contract currently defines the route shapes in `docs/API_CONTRACTS.md` and `frontend/src/services/live.ts`. Implementation must match these contracts or update the frontend deliberately in the same reviewed change.

- The frontend `Earnings` type and screen still contain percentage-commission fields from an older model. The backend's new earnings model must return zero commission for compatibility or the UI must be revised to show the ₹165 subscription model; no commission will be charged.
- The current fare screen describes the fare as an estimate and says the final fare is confirmed after the trip. The approved product requirement is to show and lock the final applicable fare before booking confirmation; update this screen when the fare API is implemented.
- The frontend tree contains `frontend/app/driver/docoments.tsx`, while `frontend/app/driver/profile.tsx` imports `./documents`. This is a pre-existing route/module filename mismatch and should be corrected in a separate frontend change.
- The frontend API contract document still mentions Railway in its introductory text. Render is the selected hosting platform.

## External integrations not configured

Google Maps proxy endpoints and native map configuration are implemented, but no Google Cloud keys have been configured. Set `GOOGLE_MAPS_SERVER_API_KEY` only in the backend secret store (Render), and set `GOOGLE_MAPS_ANDROID_API_KEY`, `GOOGLE_MAPS_IOS_API_KEY`, and the matching `EXPO_PUBLIC_GOOGLE_MAPS_IOS_API_KEY` build values for mobile builds. Payment gateway, SMS OTP provider, and production secrets remain unconfigured. Do not simulate successful money collection or OTP delivery in production.
