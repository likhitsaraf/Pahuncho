from fastapi.testclient import TestClient

from app import main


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
