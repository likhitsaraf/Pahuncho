from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app import main
from app.database import get_db
from app.routers.auth import OtpRequest


async def override_get_db():
    yield AsyncMock()


main.app.dependency_overrides[get_db] = override_get_db
client = TestClient(main.app)


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_otp_request_validates_indian_mobile_format():
    with pytest.raises(ValidationError):
        OtpRequest.model_validate({"phone": "12345", "role": "passenger"})


def test_otp_request_rejects_invalid_role():
    with pytest.raises(ValidationError):
        OtpRequest.model_validate({"phone": "+919876543210", "role": "admin"})


def test_registration_requires_authentication():
    response = client.post("/v1/me/register", json={"name": "Test User"})
    assert response.status_code == 401


def test_me_requires_authentication():
    response = client.get("/v1/me")
    assert response.status_code == 401
