from typing import Any, Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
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


class ServiceArea(BaseModel):
    id: str
    name: str
    state: str
    country: str
    enabled: bool


class ServiceAreaCheck(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)
    city: str | None = Field(default=None, min_length=1, max_length=120)


class ServiceAreaResult(BaseModel):
    serviceable: bool
    city: str | None = None
    message: str


def _normalise_name(value: str) -> str:
    return " ".join(value.casefold().strip().split())


def _point_in_polygon(lat: float, lng: float, geometry: dict[str, Any]) -> bool:
    """Small GeoJSON Polygon/MultiPolygon point-in-polygon check (coordinates are lng, lat)."""
    kind = geometry.get("type")
    coordinates = geometry.get("coordinates", [])
    polygons = [coordinates] if kind == "Polygon" else coordinates if kind == "MultiPolygon" else []

    def in_ring(ring: list[list[float]]) -> bool:
        inside = False
        j = len(ring) - 1
        for i, point in enumerate(ring):
            xi, yi = point[0], point[1]
            xj, yj = ring[j][0], ring[j][1]
            if (yi > lat) != (yj > lat):
                crossing = (xj - xi) * (lat - yi) / ((yj - yi) or 1e-15) + xi
                if lng < crossing:
                    inside = not inside
            j = i
        return inside

    for polygon in polygons:
        if not polygon or not in_ring(polygon[0]):
            continue
        if not any(in_ring(hole) for hole in polygon[1:]):
            return True
    return False


@router.get("/vehicle-categories", response_model=list[VehicleCategory])
async def list_vehicle_categories(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        text(
            """
            SELECT id::text AS id, code, name, capacity, enabled,
                   private_enabled, shared_enabled
            FROM vehicle_categories
            WHERE enabled = TRUE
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


@router.get("/service-areas", response_model=list[ServiceArea])
async def list_service_areas(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        text(
            """
            SELECT id::text AS id, name, state, country, enabled
            FROM service_areas
            WHERE enabled = TRUE
            ORDER BY name
            """
        )
    )
    return [dict(row) for row in result.mappings().all()]


@router.post("/service-area/check", response_model=ServiceAreaResult)
async def check_service_area(payload: ServiceAreaCheck, db: AsyncSession = Depends(get_db)):
    # City matching is useful for location-picker results; coordinates are checked
    # against configured GeoJSON boundaries when the client supplies no city.
    if payload.city:
        result = await db.execute(
            text(
                """
                SELECT name
                FROM service_areas
                WHERE enabled = TRUE AND normalized_name = :normalized_name
                LIMIT 1
                """
            ),
            {"normalized_name": _normalise_name(payload.city)},
        )
        row = result.mappings().first()
        if row:
            return ServiceAreaResult(
                serviceable=True,
                city=row["name"],
                message=f"Pahuncho service is available in {row['name']}.",
            )
        return ServiceAreaResult(
            serviceable=False,
            city=payload.city.strip(),
            message="Pahuncho is not available in this area yet.",
        )

    result = await db.execute(
        text(
            """
            SELECT name, boundary_geojson
            FROM service_areas
            WHERE enabled = TRUE AND boundary_geojson IS NOT NULL
            """
        )
    )
    for row in result.mappings().all():
        if _point_in_polygon(payload.lat, payload.lng, row["boundary_geojson"]):
            return ServiceAreaResult(
                serviceable=True,
                city=row["name"],
                message=f"Pahuncho service is available in {row['name']}.",
            )

    return ServiceAreaResult(
        serviceable=False,
        message="We could not confirm this location inside a configured Pahuncho service boundary.",
    )
