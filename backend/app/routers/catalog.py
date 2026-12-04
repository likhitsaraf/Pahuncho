from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db


router = APIRouter(tags=["catalog"])


class VehicleMode(BaseModel):
    mode: Literal["private", "shared"]
    enabled: bool


class VehicleCategory(BaseModel):
    id: str
    code: str
    name: str
    description: str | None = None
    capacity: int
    enabled: bool
    modes: list[VehicleMode]


@router.get("/vehicle-categories", response_model=list[VehicleCategory])
async def list_vehicle_categories(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        text(
            """
            SELECT id::text AS id, code, name, capacity, enabled,
                   private_enabled, shared_enabled
            FROM vehicle_categories
            ORDER BY CASE WHEN code = 'toto' THEN 0 ELSE 1 END, name
            """
        )
    )
    rows = result.mappings().all()
    return [
        {
            "id": row["id"],
            "code": row["code"],
            "name": row["name"],
            "capacity": row["capacity"],
            "enabled": row["enabled"],
            "modes": [
                {"mode": "private", "enabled": row["private_enabled"]},
                {"mode": "shared", "enabled": row["shared_enabled"]},
            ],
        }
        for row in rows
    ]
