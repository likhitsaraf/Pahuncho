from typing import Any

import httpx
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from ..config import settings


router = APIRouter(tags=["maps"])

PLACES_BASE = "https://places.googleapis.com/v1"
ROUTES_URL = "https://routes.googleapis.com/directions/v2:computeRoutes"
PLACE_FIELDS = "places.id,places.displayName,places.formattedAddress,places.location,places.types"
NEARBY_TYPES = [
    "transit_station",
    "bus_station",
    "train_station",
    "hospital",
    "school",
    "college",
    "university",
    "shopping_mall",
    "tourist_attraction",
]


class Coordinate(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)


class RouteRequest(BaseModel):
    origin: Coordinate
    destination: Coordinate


def _api_key() -> str:
    key = settings.google_maps_server_api_key
    if not key:
        raise HTTPException(status_code=503, detail="Google Maps services are not configured.")
    return key


def _place_kind(types: list[str]) -> str:
    mapping = {
        "train_station": "station",
        "transit_station": "station",
        "bus_station": "bus_stand",
        "hospital": "hospital",
        "school": "college",
        "college": "college",
        "university": "college",
        "shopping_mall": "market",
        "tourist_attraction": "landmark",
    }
    return next((mapping[t] for t in types if t in mapping), "landmark")


def _normalise_place(item: dict[str, Any]) -> dict[str, Any] | None:
    location = item.get("location") or {}
    if "latitude" not in location or "longitude" not in location:
        return None
    return {
        "id": item.get("id", ""),
        "name": (item.get("displayName") or {}).get("text") or item.get("formattedAddress") or "Place",
        "address": item.get("formattedAddress"),
        "lat": location["latitude"],
        "lng": location["longitude"],
        "kind": _place_kind(item.get("types") or []),
    }


async def _google_post(url: str, payload: dict[str, Any], field_mask: str) -> dict[str, Any]:
    key = _api_key()
    headers = {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": field_mask,
    }
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(url, json=payload, headers=headers)
            response.raise_for_status()
            return response.json()
    except httpx.HTTPStatusError as exc:
        # Do not leak the upstream response or API key details to clients.
        raise HTTPException(status_code=502, detail="Google Maps could not complete the request.") from exc
    except httpx.RequestError as exc:
        raise HTTPException(status_code=502, detail="Google Maps is temporarily unreachable.") from exc


@router.get("/places/search")
async def search_places(
    q: str = Query(min_length=2, max_length=180),
    lat: float | None = Query(default=None, ge=-90, le=90),
    lng: float | None = Query(default=None, ge=-180, le=180),
):
    payload: dict[str, Any] = {
        "textQuery": q,
        "regionCode": "IN",
        "languageCode": "en",
        "maxResultCount": 8,
    }
    if (lat is None) != (lng is None):
        raise HTTPException(status_code=422, detail="Both lat and lng are required.")
    if lat is not None and lng is not None:
        payload["locationBias"] = {
            "circle": {
                "center": {"latitude": lat, "longitude": lng},
                "radius": 25000.0,
            }
        }
    data = await _google_post(
        f"{PLACES_BASE}/places:searchText",
        payload,
        PLACE_FIELDS,
    )
    return [place for item in data.get("places", []) if (place := _normalise_place(item))]


@router.get("/places/nearby")
async def nearby_places(
    lat: float | None = Query(default=None, ge=-90, le=90),
    lng: float | None = Query(default=None, ge=-180, le=180),
    radius_m: int = Query(default=5000, ge=500, le=50000),
):
    # The home screen can load before location permission is granted.
    if lat is None and lng is None:
        return []
    if lat is None or lng is None:
        raise HTTPException(status_code=422, detail="Both lat and lng are required.")
    payload = {
        "includedTypes": NEARBY_TYPES,
        "maxResultCount": 12,
        "locationRestriction": {
            "circle": {
                "center": {"latitude": lat, "longitude": lng},
                "radius": float(radius_m),
            }
        },
        "rankPreference": "DISTANCE",
        "languageCode": "en",
        "regionCode": "IN",
    }
    data = await _google_post(
        f"{PLACES_BASE}/places:searchNearby",
        payload,
        PLACE_FIELDS,
    )
    return [place for item in data.get("places", []) if (place := _normalise_place(item))]


@router.post("/routes/compute")
async def compute_route(payload: RouteRequest):
    data = await _google_post(
        ROUTES_URL,
        {
            "origin": {"location": {"latLng": {"latitude": payload.origin.lat, "longitude": payload.origin.lng}}},
            "destination": {"location": {"latLng": {"latitude": payload.destination.lat, "longitude": payload.destination.lng}}},
            "travelMode": "DRIVE",
            "routingPreference": "TRAFFIC_AWARE",
            "polylineQuality": "OVERVIEW",
            "polylineEncoding": "ENCODED_POLYLINE",
            "languageCode": "en-IN",
            "units": "METRIC",
        },
        "routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline",
    )
    routes = data.get("routes") or []
    if not routes:
        raise HTTPException(status_code=404, detail="No driving route was found between these locations.")
    route = routes[0]
    duration = (route.get("duration") or "0s").removesuffix("s")
    try:
        duration_seconds = int(float(duration))
    except ValueError:
        duration_seconds = 0
    return {
        "distance_meters": route.get("distanceMeters", 0),
        "duration_seconds": duration_seconds,
        "encoded_polyline": (route.get("polyline") or {}).get("encodedPolyline", ""),
    }
