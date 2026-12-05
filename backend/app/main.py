from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from .config import settings
from .database import engine
from .routers.auth import profile_router, router as auth_router
from .routers.catalog import router as catalog_router
from .routers.maps import router as maps_router


@asynccontextmanager
async def lifespan(_: FastAPI):
    yield
    if engine is not None:
        await engine.dispose()


app = FastAPI(
    title=settings.app_name,
    version="0.3.0",
    description="Passenger, driver, ride, subscription, and maps API for Pahuncho.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Idempotency-Key"],
)


@app.get("/", tags=["system"])
async def root() -> dict[str, str]:
    return {"app": "Pahuncho", "status": "ok", "docs": "/docs"}


@app.get("/health", tags=["system"])
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/ready", tags=["system"])
async def readiness() -> dict[str, str]:
    if engine is None:
        return {"status": "degraded", "database": "DATABASE_URL not configured"}
    async with engine.connect() as connection:
        await connection.execute(text("SELECT 1"))
    return {"status": "ready", "database": "connected"}


@app.get(f"{settings.api_v1_prefix}/health", tags=["system"])
async def api_health() -> dict[str, str]:
    return {"app": "Pahuncho", "api": "v1", "status": "ok"}


app.include_router(auth_router, prefix=settings.api_v1_prefix)
app.include_router(profile_router, prefix=settings.api_v1_prefix)
app.include_router(catalog_router, prefix=settings.api_v1_prefix)
app.include_router(maps_router, prefix=settings.api_v1_prefix)
