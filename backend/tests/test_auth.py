from unittest.mock import AsyncMock

from fastapi.testclient import TestClient

from app import main
from app.database import get_db


async def override_get_db():
    yield AsyncMock()


main.app.dependency_overrides[get_db] = override_get_db
client = TestClient(main.app)


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_otp_request_validates_indian_mobile_format():
    response = client.post("/v1/auth/otp/request", json={"phone": "12345", "role": "passenger"})
    assert response.status_code == 422


def test_otp_request_rejects_invalid_role():
    response = client.post("/v1/auth/otp/request", json={"phone": "+919876543210", "role": "admin"})
    assert response.status_code == 422


def test_registration_requires_authentication():
    response = client.post("/v1/me/register", json={"name": "Test User"})
    assert response.status_code == 401


def test_me_requires_authentication():
    response = client.get("/v1/me")
    assert response.status_code == 401
