from fastapi import FastAPI, APIRouter, UploadFile, File, Form, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import tempfile
import random
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

app = FastAPI(title="Gramin Go API")
api_router = APIRouter(prefix="/api")


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------
VehicleType = Literal["erickshaw", "shared_auto", "bike_taxi", "car_rental", "local_bus"]


class Vehicle(BaseModel):
    id: str
    type: VehicleType
    label_en: str
    label_hi: str
    label_bn: str
    base_fare: float
    per_km: float
    capacity: int
    eta_min: int
    available: int
    hint_en: str


class RideCreate(BaseModel):
    vehicle_type: VehicleType
    pickup: str
    dropoff: str
    fare: float
    wait_time_min: int
    language: str = "en"


class Ride(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    vehicle_type: VehicleType
    pickup: str
    dropoff: str
    fare: float
    wait_time_min: int
    language: str = "en"
    status: str = "confirmed"
    driver_name: str = "Ratan Kaka"
    driver_phone: str = "+91 98300 00000"
    driver_rating: float = 4.8
    plate: str = "WB 67 AB 2024"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class RideRating(BaseModel):
    stars: int
    tip: float = 0.0
    note: str = ""


class Transcript(BaseModel):
    transcript: str
    field: str
    language: str


# ---------------------------------------------------------------------------
# Seed vehicles (static catalog)
# ---------------------------------------------------------------------------
VEHICLES: List[Vehicle] = [
    Vehicle(id="erickshaw", type="erickshaw", label_en="E-Rickshaw", label_hi="ई-रिक्शा",
            label_bn="ই-রিকশা", base_fare=20, per_km=8, capacity=4, eta_min=3, available=12,
            hint_en="Zero emission, ideal for short hops"),
    Vehicle(id="shared_auto", type="shared_auto", label_en="Shared Auto", label_hi="शेयर ऑटो",
            label_bn="শেয়ার অটো", base_fare=15, per_km=6, capacity=5, eta_min=5, available=18,
            hint_en="Cheapest, shared with 3-4 riders"),
    Vehicle(id="bike_taxi", type="bike_taxi", label_en="Bike Taxi", label_hi="बाइक टैक्सी",
            label_bn="বাইক ট্যাক্সি", base_fare=25, per_km=7, capacity=1, eta_min=2, available=9,
            hint_en="Fastest through busy lanes"),
    Vehicle(id="car_rental", type="car_rental", label_en="Car Rental", label_hi="कार किराए",
            label_bn="গাড়ি ভাড়া", base_fare=80, per_km=14, capacity=4, eta_min=8, available=5,
            hint_en="AC comfort for family trips"),
    Vehicle(id="local_bus", type="local_bus", label_en="Local Bus", label_hi="लोकल बस",
            label_bn="লোকাল বাস", base_fare=10, per_km=2, capacity=40, eta_min=12, available=3,
            hint_en="Fixed route, city network"),
]


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@api_router.get("/")
async def root():
    return {"app": "Gramin Go", "status": "ok"}


@api_router.get("/vehicles", response_model=List[Vehicle])
async def list_vehicles():
    return VEHICLES


@api_router.get("/demand")
async def demand_snapshot():
    # Playful mock: rider/driver counts around a small city.
    return {
        "riders_waiting": random.randint(40, 90),
        "drivers_online": random.randint(60, 140),
        "surge_level": random.choice(["calm", "busy", "peak"]),
        "hotspots": [
            {"name": "Machanatala", "riders": random.randint(4, 18)},
            {"name": "Rail Bazar", "riders": random.randint(6, 24)},
            {"name": "Lalbandh", "riders": random.randint(2, 10)},
            {"name": "College Road", "riders": random.randint(5, 20)},
        ],
    }


@api_router.post("/fare/estimate")
async def estimate_fare(payload: dict):
    vt = payload.get("vehicle_type", "shared_auto")
    distance_km = float(payload.get("distance_km", 3.5))
    v = next((x for x in VEHICLES if x.type == vt), VEHICLES[1])
    base = v.base_fare + v.per_km * distance_km
    return {
        "vehicle_type": vt,
        "min_fare": round(base * 0.85, 0),
        "recommended_fare": round(base, 0),
        "max_fare": round(base * 1.35, 0),
        "eta_min": v.eta_min,
    }


@api_router.post("/rides", response_model=Ride)
async def create_ride(payload: RideCreate):
    ride = Ride(**payload.model_dump())
    await db.rides.insert_one(ride.model_dump())
    return ride


@api_router.get("/rides/{ride_id}", response_model=Ride)
async def get_ride(ride_id: str):
    doc = await db.rides.find_one({"id": ride_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Ride not found")
    return Ride(**doc)


@api_router.post("/rides/{ride_id}/rate")
async def rate_ride(ride_id: str, rating: RideRating):
    res = await db.rides.update_one(
        {"id": ride_id},
        {"$set": {"rating": rating.model_dump(), "status": "completed"}},
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Ride not found")
    return {"ok": True}


# ---- STT --------------------------------------------------------------------
ALLOWED_AUDIO = {
    "audio/m4a", "audio/mp4", "audio/mpeg", "audio/wav", "audio/x-wav",
    "audio/webm", "audio/ogg", "application/octet-stream",
}


@api_router.post("/stt/transcribe", response_model=Transcript)
async def transcribe(
    audio: UploadFile = File(...),
    field: str = Form("pickup"),
    language: str = Form("auto"),
):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(500, "Voice service not configured")

    data = await audio.read(25 * 1024 * 1024 + 1)
    if len(data) > 25 * 1024 * 1024:
        raise HTTPException(413, "Audio too large")

    suffix = ".webm" if (audio.content_type or "").endswith("webm") else ".m4a"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as f:
        f.write(data)
        path = f.name

    try:
        # Route audio through emergentintegrations OpenAI Whisper.
        try:
            from emergentintegrations.llm.openai.speech_to_text import OpenAISpeechToText  # type: ignore
        except Exception:  # pragma: no cover
            from emergentintegrations.llm.openai import OpenAISpeechToText  # type: ignore

        stt = OpenAISpeechToText(api_key=EMERGENT_LLM_KEY)
        lang_hint = None if language in ("auto", "", None) else language
        with open(path, "rb") as fh:
            try:
                result = stt.transcribe(file=fh, language=lang_hint)
            except TypeError:
                fh.seek(0)
                result = stt.transcribe(fh)

        text = getattr(result, "text", None) or (result.get("text") if isinstance(result, dict) else str(result))
        text = (text or "").strip()
        if not text:
            raise HTTPException(422, "No speech detected")

        await db.voice_transcripts.insert_one(
            {"id": str(uuid.uuid4()), "field": field, "language": language,
             "transcript": text, "at": datetime.now(timezone.utc).isoformat()}
        )
        return Transcript(transcript=text, field=field, language=language)
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("stt failure")
        raise HTTPException(500, f"Voice service error: {e}")
    finally:
        try:
            Path(path).unlink(missing_ok=True)
        except Exception:
            pass


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
