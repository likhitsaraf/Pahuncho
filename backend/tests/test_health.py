from types import SimpleNamespace
from unittest.mock import AsyncMock

from fastapi.testclient import TestClient

from app import main
from app.database import get_db


client = TestClient(main.app)


def test_root_health_payload():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["app"] == "Pahuncho"
    assert response.json()["status"] == "ok"


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_versioned_health_endpoint():
    response = client.get("/v1/health")
    assert response.status_code == 200
    assert response.json() == {"app": "Pahuncho", "api": "v1", "status": "ok"}


def test_readiness_reports_missing_database(monkeypatch):
    monkeypatch.setattr(main, "engine", None)
    response = client.get("/ready")
    assert response.status_code == 200
    assert response.json()["status"] == "degraded"


def test_vehicle_categories_returns_private_and_shared_modes():
    fake_db = SimpleNamespace(
        execute=AsyncMock(
            return_value=SimpleNamespace(
                mappings=lambda: SimpleNamespace(
                    all=lambda: [
                        {
                            "id": "category-1",
                            "code": "toto",
                            "name": "E-Rickshaw",
                            "capacity": 4,
                            "enabled": True,
                            "private_enabled": True,
                            "shared_enabled": True,
                        }
                    ]
                )
            )
        )
    )

    async def override_get_db():
        yield fake_db

    main.app.dependency_overrides[get_db] = override_get_db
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


def test_vehicle_categories_returns_service_unavailable_without_database():
    response = client.get("/v1/vehicle-categories")
    assert response.status_code == 503
    assert response.json()["detail"] == "Database is not configured"
