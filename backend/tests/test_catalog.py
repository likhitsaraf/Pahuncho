from types import SimpleNamespace
from unittest.mock import AsyncMock

from fastapi.testclient import TestClient

from app import main
from app.database import get_db


client = TestClient(main.app)


def override_db(rows):
    fake_db = SimpleNamespace(
        execute=AsyncMock(
            return_value=SimpleNamespace(
                mappings=lambda: SimpleNamespace(
                    all=lambda: rows,
                    first=lambda: rows[0] if rows else None,
                )
            )
        )
    )

    async def dependency():
        yield fake_db

    main.app.dependency_overrides[get_db] = dependency
    return fake_db


def test_service_areas_lists_only_enabled_rows():
    override_db([
        {"id": "area-1", "name": "Bankura", "state": "West Bengal", "country": "India", "enabled": True}
    ])
    try:
        response = client.get("/v1/service-areas")
    finally:
        main.app.dependency_overrides.pop(get_db, None)

    assert response.status_code == 200
    assert response.json()[0]["name"] == "Bankura"


def test_service_area_check_accepts_normalised_supported_city():
    db = override_db([{"name": "Jhatipadi"}])
    try:
        response = client.post(
            "/v1/service-area/check",
            json={"lat": 23.23, "lng": 87.07, "city": "  JHATIPADI "},
        )
    finally:
        main.app.dependency_overrides.pop(get_db, None)

    assert response.status_code == 200
    assert response.json()["serviceable"] is True
    assert response.json()["city"] == "Jhatipadi"
    db.execute.assert_awaited_once()


def test_service_area_check_rejects_unsupported_city():
    override_db([])
    try:
        response = client.post(
            "/v1/service-area/check",
            json={"lat": 22.57, "lng": 88.36, "city": "Kolkata"},
        )
    finally:
        main.app.dependency_overrides.pop(get_db, None)

    assert response.status_code == 200
    assert response.json()["serviceable"] is False


def test_service_area_check_uses_geojson_polygon_without_city():
    polygon = {
        "type": "Polygon",
        "coordinates": [[[87.0, 23.0], [88.0, 23.0], [88.0, 24.0], [87.0, 24.0], [87.0, 23.0]]],
    }
    override_db([{"name": "Bankura", "boundary_geojson": polygon}])
    try:
        response = client.post("/v1/service-area/check", json={"lat": 23.5, "lng": 87.5})
    finally:
        main.app.dependency_overrides.pop(get_db, None)

    assert response.status_code == 200
    assert response.json()["serviceable"] is True
    assert response.json()["city"] == "Bankura"


def test_service_area_check_rejects_invalid_coordinates():
    override_db([])
    try:
        response = client.post("/v1/service-area/check", json={"lat": 100, "lng": 87})
    finally:
        main.app.dependency_overrides.pop(get_db, None)
    assert response.status_code == 422


def test_vehicle_categories_returns_private_and_shared_modes():
    override_db([
        {
            "id": "category-1",
            "code": "toto",
            "name": "E-Rickshaw",
            "capacity": 4,
            "enabled": True,
            "private_enabled": True,
            "shared_enabled": True,
        }
    ])
    try:
        response = client.get("/v1/vehicle-categories")
    finally:
        main.app.dependency_overrides.pop(get_db, None)

    assert response.status_code == 200
    category = response.json()[0]
    assert category["code"] == "toto"
    assert category["modes"] == [
        {"mode": "private", "enabled": True},
        {"mode": "shared", "enabled": True},
    ]


def test_catalog_endpoints_return_service_unavailable_without_database():
    response = client.get("/v1/vehicle-categories")
    assert response.status_code == 503
    assert response.json()["detail"] == "Database is not configured"
