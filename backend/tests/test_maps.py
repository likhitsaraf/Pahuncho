from fastapi.testclient import TestClient

from app import main
from app.config import settings
from app.routers import maps


client = TestClient(main.app)


def test_maps_endpoints_fail_closed_when_server_key_is_missing(monkeypatch):
    monkeypatch.setattr(settings, "google_maps_server_api_key", None)
    search = client.get("/v1/places/search", params={"q": "Bankura"})
    route = client.post(
        "/v1/routes/compute",
        json={"origin": {"lat": 23.23, "lng": 87.07}, "destination": {"lat": 23.24, "lng": 87.08}},
    )
    assert search.status_code == 503
    assert route.status_code == 503
    assert search.json()["detail"] == "Google Maps services are not configured."


def test_places_search_maps_google_place_fields(monkeypatch):
    async def fake_google_post(url, payload, field_mask):
        assert url.endswith("/places:searchText")
        assert payload["textQuery"] == "Bankura station"
        assert "places.location" in field_mask
        return {
            "places": [
                {
                    "id": "google-place-1",
                    "displayName": {"text": "Bankura Railway Station"},
                    "formattedAddress": "Bankura, West Bengal, India",
                    "location": {"latitude": 23.23, "longitude": 87.07},
                    "types": ["train_station"],
                }
            ]
        }

    monkeypatch.setattr(maps, "_google_post", fake_google_post)
    monkeypatch.setattr(settings, "google_maps_server_api_key", "test-only")
    response = client.get("/v1/places/search", params={"q": "Bankura station"})
    assert response.status_code == 200
    assert response.json() == [
        {
            "id": "google-place-1",
            "name": "Bankura Railway Station",
            "address": "Bankura, West Bengal, India",
            "lat": 23.23,
            "lng": 87.07,
            "kind": "station",
        }
    ]


def test_route_rejects_invalid_coordinates():
    response = client.post(
        "/v1/routes/compute",
        json={"origin": {"lat": 123, "lng": 87}, "destination": {"lat": 23.24, "lng": 87.08}},
    )
    assert response.status_code == 422


def test_places_search_rejects_incomplete_location_bias():
    response = client.get("/v1/places/search", params={"q": "Bankura", "lat": 23.23})
    assert response.status_code == 422


def test_route_returns_google_distance_duration_and_polyline(monkeypatch):
    async def fake_google_post(url, payload, field_mask):
        assert url.endswith("/directions/v2:computeRoutes")
        assert payload["travelMode"] == "DRIVE"
        assert payload["origin"]["location"]["latLng"]["latitude"] == 23.23
        assert "routes.distanceMeters" in field_mask
        return {
            "routes": [{
                "distanceMeters": 4200,
                "duration": "780s",
                "polyline": {"encodedPolyline": "test_polyline"},
            }]
        }

    monkeypatch.setattr(maps, "_google_post", fake_google_post)
    monkeypatch.setattr(settings, "google_maps_server_api_key", "test-only")
    response = client.post(
        "/v1/routes/compute",
        json={"origin": {"lat": 23.23, "lng": 87.07}, "destination": {"lat": 23.24, "lng": 87.08}},
    )
    assert response.status_code == 200
    assert response.json() == {
        "distance_meters": 4200,
        "duration_seconds": 780,
        "encoded_polyline": "test_polyline",
    }


def test_nearby_places_returns_empty_without_location_permission():
    response = client.get("/v1/places/nearby")
    assert response.status_code == 200
    assert response.json() == []
