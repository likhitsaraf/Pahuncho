import hmac
import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr, Field, field_validator
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import settings
from ..database import get_db
from ..security import current_user, hash_otp, hash_refresh, issue_access_token, new_refresh_token, public_user


router = APIRouter(prefix="/auth", tags=["authentication"])
profile_router = APIRouter(tags=["profile"])


class OtpRequest(BaseModel):
    phone: str
    role: str

    @field_validator("phone")
    @classmethod
    def valid_indian_phone(cls, value: str) -> str:
        if not value.startswith("+91") or len(value) != 13 or not value[3:].isdigit() or value[3] not in "6789":
            raise ValueError("Use a valid Indian mobile number in +91 format")
        return value

    @field_validator("role")
    @classmethod
    def valid_role(cls, value: str) -> str:
        if value not in {"passenger", "driver"}:
            raise ValueError("Role must be passenger or driver")
        return value


class OtpVerify(BaseModel):
    phone: str
    code: str = Field(pattern=r"^\d{6}$")
    request_id: UUID
    role: str

    @field_validator("phone")
    @classmethod
    def valid_phone(cls, value: str) -> str:
        return OtpRequest.valid_indian_phone(value)

    @field_validator("role")
    @classmethod
    def valid_role(cls, value: str) -> str:
        return OtpRequest.valid_role(value)


class RefreshRequest(BaseModel):
    refresh_token: str = Field(min_length=30, max_length=256)


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr | None = None
    gender: str | None = None

    @field_validator("gender")
    @classmethod
    def valid_gender(cls, value: str | None) -> str | None:
        if value is not None and value not in {"male", "female", "other"}:
            raise ValueError("Invalid gender")
        return value


class ProfilePatch(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    email: EmailStr | None = None
    gender: str | None = None

    @field_validator("gender")
    @classmethod
    def valid_gender(cls, value: str | None) -> str | None:
        if value is not None and value not in {"male", "female", "other"}:
            raise ValueError("Invalid gender")
        return value


async def _save_session(db: AsyncSession, user_id: str, refresh: str) -> None:
    await db.execute(
        text("INSERT INTO refresh_sessions (user_id, token_hash, expires_at) VALUES (:user_id, :token_hash, :expires_at)"),
        {
            "user_id": user_id,
            "token_hash": hash_refresh(refresh),
            "expires_at": datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_days),
        },
    )


@router.post("/otp/request")
async def request_otp(payload: OtpRequest, db: AsyncSession = Depends(get_db)):
    if settings.otp_provider != "console" or settings.app_env == "production":
        raise HTTPException(status_code=503, detail="SMS OTP delivery is not configured yet")
    recent = await db.execute(
        text("SELECT created_at FROM otp_challenges WHERE phone_e164 = :phone AND role = :role ORDER BY created_at DESC LIMIT 1"),
        {"phone": payload.phone, "role": payload.role},
    )
    previous = recent.mappings().first()
    now = datetime.now(timezone.utc)
    if previous and (now - previous["created_at"]).total_seconds() < 30:
        raise HTTPException(status_code=429, detail="Please wait before requesting another OTP")

    code = f"{secrets.randbelow(1_000_000):06d}"
    request_id = uuid4()
    await db.execute(
        text(
            """
            INSERT INTO otp_challenges (id, phone_e164, role, code_hash, expires_at)
            VALUES (:id, :phone, :role, :code_hash, :expires_at)
            """
        ),
        {
            "id": str(request_id),
            "phone": payload.phone,
            "role": payload.role,
            "code_hash": hash_otp(payload.phone, str(request_id), code),
            "expires_at": now + timedelta(seconds=settings.otp_ttl_seconds),
        },
    )
    await db.commit()

    if settings.otp_provider == "console" and settings.app_env != "production":
        print(f"[Pahuncho development OTP] {payload.phone}: {code} (request {request_id})")
    else:
        raise HTTPException(status_code=503, detail="SMS OTP delivery is not configured yet")
    return {"request_id": str(request_id), "resend_after_sec": 30}


@router.post("/otp/verify")
async def verify_otp(payload: OtpVerify, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        text(
            """
            SELECT id, code_hash, expires_at, attempts, consumed_at
            FROM otp_challenges
            WHERE id = :id AND phone_e164 = :phone AND role = :role
            FOR UPDATE
            """
        ),
        {"id": str(payload.request_id), "phone": payload.phone, "role": payload.role},
    )
    challenge = result.mappings().first()
    now = datetime.now(timezone.utc)
    if not challenge or challenge["consumed_at"] is not None:
        raise HTTPException(status_code=400, detail="OTP request is invalid or already used")
    if challenge["expires_at"] <= now:
        raise HTTPException(status_code=400, detail="OTP has expired")
    if challenge["attempts"] >= settings.otp_max_attempts:
        raise HTTPException(status_code=429, detail="Too many incorrect OTP attempts")

    expected = hash_otp(payload.phone, str(payload.request_id), payload.code)
    if not hmac.compare_digest(challenge["code_hash"], expected):
        await db.execute(text("UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = :id"), {"id": str(payload.request_id)})
        await db.commit()
        raise HTTPException(status_code=400, detail="Incorrect OTP")

    await db.execute(text("UPDATE otp_challenges SET consumed_at = :now WHERE id = :id"), {"now": now, "id": str(payload.request_id)})
    user_result = await db.execute(
        text(
            """
            INSERT INTO users (role, phone_e164)
            VALUES (:role, :phone)
            ON CONFLICT (phone_e164) DO UPDATE SET updated_at = now()
            RETURNING id::text AS id, role, phone_e164, full_name, email, gender, referral_code, is_active
            """
        ),
        {"role": payload.role, "phone": payload.phone},
    )
    user = dict(user_result.mappings().one())
    if user["role"] != payload.role:
        raise HTTPException(status_code=409, detail="This mobile number is registered under a different account type")
    if not user["is_active"]:
        raise HTTPException(status_code=403, detail="Account is unavailable")
    refresh = new_refresh_token()
    await _save_session(db, user["id"], refresh)
    await db.commit()
    return {
        "access_token": issue_access_token(user["id"], user["role"]),
        "refresh_token": refresh,
        "user": public_user(user),
        "is_new_user": user["full_name"] is None,
    }


@router.post("/refresh")
async def refresh_session(payload: RefreshRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        text(
            """
            SELECT s.id::text AS session_id, s.user_id::text AS user_id,
                   u.role, u.phone_e164, u.full_name, u.email, u.gender,
                   u.referral_code, u.is_active
            FROM refresh_sessions s JOIN users u ON u.id = s.user_id
            WHERE s.token_hash = :token_hash AND s.revoked_at IS NULL AND s.expires_at > now()
            FOR UPDATE OF s
            """
        ),
        {"token_hash": hash_refresh(payload.refresh_token)},
    )
    row = result.mappings().first()
    if not row or not row["is_active"]:
        raise HTTPException(status_code=401, detail="Refresh token is invalid or expired")
    await db.execute(text("UPDATE refresh_sessions SET revoked_at = now() WHERE id = :id"), {"id": row["session_id"]})
    refresh = new_refresh_token()
    await _save_session(db, row["user_id"], refresh)
    await db.commit()
    return {"access_token": issue_access_token(row["user_id"], row["role"]), "refresh_token": refresh}


@router.post("/logout", status_code=204)
async def logout(user: dict = Depends(current_user), db: AsyncSession = Depends(get_db)):
    # Frontend currently sends no refresh-token body; revoke all sessions for this account.
    await db.execute(
        text("UPDATE refresh_sessions SET revoked_at = now() WHERE user_id = :id AND revoked_at IS NULL"),
        {"id": user["id"]},
    )
    await db.commit()
    return None


@profile_router.get("/me")
async def me(user: dict = Depends(current_user)):
    return public_user(user)


@profile_router.post("/me/register")
async def register(payload: RegisterRequest, user: dict = Depends(current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        text(
            """
            UPDATE users SET full_name = :name, email = :email, gender = :gender, updated_at = now()
            WHERE id = :id AND is_active = TRUE
            RETURNING id::text AS id, role, phone_e164, full_name, email, gender, referral_code
            """
        ),
        {"name": payload.name.strip(), "email": payload.email, "gender": payload.gender, "id": user["id"]},
    )
    updated = result.mappings().first()
    if not updated:
        raise HTTPException(status_code=404, detail="User account not found")
    await db.commit()
    return public_user(dict(updated))


@profile_router.patch("/me")
async def update_profile(payload: ProfilePatch, user: dict = Depends(current_user), db: AsyncSession = Depends(get_db)):
    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        return public_user(user)
    if "name" in changes:
        changes["full_name"] = changes.pop("name")
    assignments = [f"{column} = :{column}" for column in changes]
    assignments.append("updated_at = now()")
    result = await db.execute(
        text(
            f"UPDATE users SET {', '.join(assignments)} WHERE id = :id AND is_active = TRUE "
            "RETURNING id::text AS id, role, phone_e164, full_name, email, gender, referral_code"
        ),
        {**changes, "id": user["id"]},
    )
    updated = result.mappings().first()
    if not updated:
        raise HTTPException(status_code=404, detail="User account not found")
    await db.commit()
    return public_user(dict(updated))
