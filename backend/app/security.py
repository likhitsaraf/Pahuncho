import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .config import settings


bearer = HTTPBearer(auto_error=False)


def _secret() -> str:
    if settings.app_env == "production" and settings.jwt_secret == "development-only-change-me":
        raise RuntimeError("JWT_SECRET must be set in production")
    return settings.jwt_secret


def hash_otp(phone: str, request_id: str, code: str) -> str:
    message = f"{phone}:{request_id}:{code}".encode()
    return hmac.new(_secret().encode(), message, hashlib.sha256).hexdigest()


def hash_refresh(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def issue_access_token(user_id: str, role: str) -> str:
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {"sub": user_id, "role": role, "iat": now, "exp": now + timedelta(minutes=settings.access_token_minutes)},
        _secret(),
        algorithm="HS256",
    )


def decode_access_token(token: str) -> dict:
    try:
        return jwt.decode(token, _secret(), algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired access token")


def new_refresh_token() -> str:
    return secrets.token_urlsafe(48)


async def current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> dict:
    if credentials is None:
        raise HTTPException(status_code=401, detail="Authentication required")
    claims = decode_access_token(credentials.credentials)
    try:
        user_id = str(UUID(claims["sub"]))
    except (KeyError, ValueError):
        raise HTTPException(status_code=401, detail="Invalid access token")
    from sqlalchemy import text
    from .database import SessionLocal

    if SessionLocal is None:
        raise HTTPException(status_code=503, detail="Database is not configured")
    async with SessionLocal() as db:
        result = await db.execute(
            text("SELECT id::text, role, phone_e164, full_name, email, gender, referral_code, is_active FROM users WHERE id = :id"),
            {"id": user_id},
        )
        user = result.mappings().first()
    if not user or not user["is_active"]:
        raise HTTPException(status_code=401, detail="Account is unavailable")
    return dict(user)


def public_user(row: dict) -> dict:
    return {
        "id": str(row["id"]),
        "role": row["role"],
        "phone": row["phone_e164"],
        "name": row.get("full_name"),
        "email": row.get("email"),
        "gender": row.get("gender"),
        "referral_code": row.get("referral_code"),
    }
