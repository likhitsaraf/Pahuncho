# Gramin Go backend regression tests (vehicles, demand, fare, rides, rating)
import os
import pytest
import requests


def _base_url():
    url = os.environ.get("EXPO_PUBLIC_BACKEND_URL") or os.environ.get("EXPO_BACKEND_URL")
    if not url:
        with open("/app/frontend/.env") as f:
            for line in f:
                if line.startswith("EXPO_PUBLIC_BACKEND_URL="):
                    url = line.split("=", 1)[1].strip().strip('"')
    return url.rstrip("/")


BASE_URL = _base_url()
CREATED_IDS = []


@pytest.fixture(scope="module")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    yield s
    # cleanup only rides we created, by id
    if CREATED_IDS:
        try:
            from pymongo import MongoClient
            env = {}
            with open("/app/backend/.env") as f:
                for line in f:
                    if "=" in line:
                        k, v = line.strip().split("=", 1)
                        env[k] = v.strip('"')
            c = MongoClient(env["MONGO_URL"])
            c[env["DB_NAME"]].rides.delete_many({"id": {"$in": CREATED_IDS}})
        except Exception as e:
            print(f"cleanup failed: {e}")


# Health
def test_root(api):
    r = api.get(f"{BASE_URL}/api/")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


# Vehicles catalog
def test_vehicles(api):
    r = api.get(f"{BASE_URL}/api/vehicles")
    assert r.status_code == 200
    data = r.json()
    types = [v["type"] for v in data]
    assert types == ["erickshaw", "shared_auto", "bike_taxi", "car_rental", "local_bus"]
    for v in data:
        assert "_id" not in v
        assert isinstance(v["base_fare"], (int, float))
        assert v["label_hi"] and v["label_bn"]


# Demand (MOCKED random)
def test_demand(api):
    r = api.get(f"{BASE_URL}/api/demand")
    assert r.status_code == 200
    d = r.json()
    assert 40 <= d["riders_waiting"] <= 90
    assert 60 <= d["drivers_online"] <= 140
    assert d["surge_level"] in ("calm", "busy", "peak")
    assert len(d["hotspots"]) == 4
    assert any(h["name"] == "Rail Bazar" for h in d["hotspots"])


# Fare estimate
def test_fare_estimate(api):
    r = api.post(f"{BASE_URL}/api/fare/estimate", json={"vehicle_type": "erickshaw", "distance_km": 5})
    assert r.status_code == 200
    d = r.json()
    assert d["recommended_fare"] == 60  # 20 + 8*5
    assert d["min_fare"] == round(60 * 0.85)
    assert d["max_fare"] == round(60 * 1.35)
    assert d["eta_min"] == 3


def test_fare_estimate_default(api):
    r = api.post(f"{BASE_URL}/api/fare/estimate", json={})
    assert r.status_code == 200
    assert r.json()["vehicle_type"] == "shared_auto"


# Rides create -> get -> rate
def test_ride_flow(api):
    payload = {"vehicle_type": "bike_taxi", "pickup": "TEST_Rail Bazar", "dropoff": "TEST_Lalbandh",
               "fare": 45, "wait_time_min": 2, "language": "hi"}
    r = api.post(f"{BASE_URL}/api/rides", json=payload)
    assert r.status_code == 200
    ride = r.json()
    CREATED_IDS.append(ride["id"])
    assert ride["status"] == "confirmed"
    assert ride["pickup"] == "TEST_Rail Bazar"
    assert ride["fare"] == 45
    assert "_id" not in ride

    g = api.get(f"{BASE_URL}/api/rides/{ride['id']}")
    assert g.status_code == 200
    assert g.json()["dropoff"] == "TEST_Lalbandh"
    assert g.json()["language"] == "hi"

    rt = api.post(f"{BASE_URL}/api/rides/{ride['id']}/rate", json={"stars": 5, "tip": 20, "note": "TEST_"})
    assert rt.status_code == 200
    assert rt.json() == {"ok": True}

    g2 = api.get(f"{BASE_URL}/api/rides/{ride['id']}")
    assert g2.json()["status"] == "completed"


def test_ride_invalid_vehicle(api):
    r = api.post(f"{BASE_URL}/api/rides", json={"vehicle_type": "rocket", "pickup": "a", "dropoff": "b",
                                                "fare": 1, "wait_time_min": 1})
    assert r.status_code == 422


def test_ride_not_found(api):
    assert api.get(f"{BASE_URL}/api/rides/nonexistent-id").status_code == 404


def test_rate_not_found(api):
    r = api.post(f"{BASE_URL}/api/rides/nonexistent-id/rate", json={"stars": 4})
    assert r.status_code == 404
