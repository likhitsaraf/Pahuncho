// DEMO MODE ONLY — clearly-labelled sample data for frontend previews.
// Nothing here is real: no real drivers, GPS, OTP security, payments or bookings.
// Disable with EXPO_PUBLIC_DEMO_MODE=false. Never import this file from screens directly.
import { storage } from "../utils/storage";
import { tokens } from "../services/http";
import type { Api } from "../services/live";
import type * as T from "../types";

const wait = (ms = 450) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date().toISOString();
const uid = () => Math.random().toString(36).slice(2, 10);
const DEMO_USER_KEY = "pahuncho.demo.user";
const DEMO_DRIVER_KEY = "pahuncho.demo.driver";
export const DEMO_OTP = "123456";

// Sample towns/places around Bankura (selected West Bengal towns, Kolkata excluded).
export const demoPlaces: T.Place[] = [
  { id: "p1", name: "Bankura Railway Station", address: "Station Rd, Bankura", lat: 23.2353, lng: 87.0712, kind: "station" },
  { id: "p2", name: "Bankura Christian College", address: "College Rd, Bankura", lat: 23.2416, lng: 87.0631, kind: "college" },
  { id: "p3", name: "Machantala Market", address: "Machantala, Bankura", lat: 23.2326, lng: 87.0779, kind: "market" },
  { id: "p4", name: "Bankura Bus Stand", address: "Bus Stand Rd, Bankura", lat: 23.2297, lng: 87.0687, kind: "bus_stand" },
  { id: "p5", name: "Bankura Sammilani Medical College", address: "Kenduadihi, Bankura", lat: 23.2478, lng: 87.0832, kind: "hospital" },
  { id: "p6", name: "Lalbandh", address: "Lalbandh, Bankura", lat: 23.2379, lng: 87.0858, kind: "landmark" },
  { id: "p7", name: "Bishnupur Rasmancha", address: "Bishnupur", lat: 23.0745, lng: 87.3197, kind: "landmark" },
];
const kolkata: T.Place = { id: "kol", name: "Howrah Station, Kolkata", address: "Kolkata", lat: 22.5839, lng: 88.3425, kind: "station" };

const categories: T.VehicleCategory[] = [
  { id: "toto", code: "toto", name: "Private E-Rickshaw", capacity: 4, enabled: true, description: "Zero-emission private ride",
    modes: [{ mode: "private", enabled: true }, { mode: "shared", enabled: true }] },
  { id: "shared_auto", code: "shared_auto", name: "Sharing E-Rickshaw", capacity: 5, enabled: true, description: "In a 5-seater vehicle, 2 seats are available for new passengers.",
    modes: [{ mode: "shared", enabled: true }] },
  { id: "car", code: "car", name: "Car", capacity: 4, enabled: false, modes: [{ mode: "private", enabled: false }] },
  { id: "bike", code: "bike", name: "Bike", capacity: 1, enabled: false, modes: [{ mode: "private", enabled: false }] },
  { id: "bus", code: "bus", name: "Bus", capacity: 40, enabled: false, modes: [{ mode: "shared", enabled: false }] },
];

const demoDriver: T.DriverPublic = {
  id: "demo-driver",
  name: "Sample Driver (Demo)",
  phone: "+910000000000",
  whatsapp: "+910000000000",
  vehicle_number: "WB-DEMO-0000",
  vehicle_model: "E-Rickshaw",
  rating: 4.7,
};

function km(a: T.LatLng, b: T.LatLng) {
  const R = 6371, dLat = ((b.lat - a.lat) * Math.PI) / 180, dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Math.max(0.6, 2 * R * Math.asin(Math.sqrt(x)) * 1.3);
}

const rides: T.Ride[] = [
  {
    id: "demo-h1", booking_code: "PH-DEMO-1001", status: "completed", pickup: demoPlaces[0], drop: demoPlaces[2],
    category_id: "toto", category_name: "E-Rickshaw / Toto", mode: "private", estimated_fare: 40, final_fare: 40,
    fare_breakdown: [{ label: "Trip fare (sample)", amount: 40 }], payment_status: "pending", payment_method: "cash",
    driver: demoDriver, created_at: new Date(Date.now() - 86400000 * 2).toISOString(), distance_km: 1.8, is_demo: true,
  },
  {
    id: "demo-h2", booking_code: "PH-DEMO-1002", status: "cancelled", pickup: demoPlaces[1], drop: demoPlaces[4],
    category_id: "toto", category_name: "E-Rickshaw / Toto", mode: "private", estimated_fare: 55, payment_status: "pending",
    payment_method: "cash", created_at: new Date(Date.now() - 86400000 * 5).toISOString(), cancel_reason: "Changed my plans",
    cancellation_charge: 0, is_demo: true,
  },
];

const listeners = new Map<string, Set<(e: T.RealtimeEvent) => void>>();
export function demoSubscribe(rideId: string, cb: (e: T.RealtimeEvent) => void) {
  if (!listeners.has(rideId)) listeners.set(rideId, new Set());
  listeners.get(rideId)!.add(cb);
  return () => listeners.get(rideId)?.delete(cb);
}
function emitRide(r: T.Ride) {
  listeners.get(r.id)?.forEach((cb) => cb({ type: "ride.status", ride: { ...r } }));
}
function emitLoc(r: T.Ride, loc: T.LatLng) {
  const location = { ...loc, updated_at: now() };
  if (r.driver) r.driver = { ...r.driver, location };
  listeners.get(r.id)?.forEach((cb) => cb({ type: "driver.location", location }));
}

// Scripted demo lifecycle (labelled "simulated" in the UI).
function runDemoLifecycle(r: T.Ride) {
  const set = (patch: Partial<T.Ride>) => {
    Object.assign(r, patch);
    emitRide(r);
  };
  setTimeout(() => {
    if (r.status !== "searching") return;
    const start = { lat: r.pickup.lat + 0.006, lng: r.pickup.lng - 0.005 };
    set({ status: "driver_assigned", driver: { ...demoDriver, eta_min: 3, location: { ...start, updated_at: now() } }, pickup_otp: "4821" });
    let step = 0;
    const iv = setInterval(() => {
      if (!["driver_assigned", "driver_arriving"].includes(r.status)) return clearInterval(iv);
      step++;
      const f = Math.min(1, step / 6);
      if (r.status === "driver_assigned") set({ status: "driver_arriving" });
      emitLoc(r, { lat: start.lat + (r.pickup.lat - start.lat) * f, lng: start.lng + (r.pickup.lng - start.lng) * f });
      if (r.driver) r.driver.eta_min = Math.max(0, Math.round(3 * (1 - f)));
      if (f >= 1) {
        clearInterval(iv);
        set({ status: "driver_arrived" });
      }
    }, 1500);
  }, 3500);
}

// Demo account registry (by role+phone) survives logout, so returning users log in with phone + OTP only.
const DEMO_SESSION_KEY = "pahuncho.demo.session";
async function demoUsers(): Promise<Record<string, T.User>> {
  return JSON.parse((await storage.getItem<string | null>(DEMO_USER_KEY, null)) ?? "{}");
}
async function getDemoUser(): Promise<T.User | null> {
  const key = await storage.getItem<string | null>(DEMO_SESSION_KEY, null);
  return key ? (await demoUsers())[key] ?? null : null;
}
async function saveDemoUser(u: T.User) {
  const all = await demoUsers();
  all[`${u.role}:${u.phone}`] = u;
  await storage.setItem(DEMO_USER_KEY, JSON.stringify(all));
  await storage.setItem(DEMO_SESSION_KEY, `${u.role}:${u.phone}`);
}
async function getDemoDriver(): Promise<T.DriverProfile> {
  const raw = await storage.getItem<string | null>(DEMO_DRIVER_KEY, null);
  const u = await getDemoUser();
  return raw
    ? JSON.parse(raw)
    : {
        id: "demo-drv", phone: u?.phone ?? "", status: "not_registered", is_online: false,
        documents: (["driving_license", "aadhaar", "vehicle_rc", "insurance", "permit", "profile_photo"] as T.DriverDocType[]).map(
          (type) => ({ type, status: "missing" as const }),
        ),
      };
}
async function saveDemoDriver(d: T.DriverProfile) {
  await storage.setItem(DEMO_DRIVER_KEY, JSON.stringify(d));
  return d;
}

let driverRide: T.DriverRide | null = null;
let pendingRequest: T.RideRequest | null = null;
let onlineSince = 0;

export const demoApi: Api = {
  auth: {
    requestOtp: async () => (await wait(), { request_id: "demo", resend_after_sec: 30 }),
    verifyOtp: async (phone, code, _r, role) => {
      await wait(700);
      if (code !== DEMO_OTP) throw new Error(`Incorrect code. (Demo mode code is ${DEMO_OTP})`);
      const existing = (await demoUsers())[`${role}:${phone}`];
      const user: T.User = existing ?? { id: "demo-" + uid(), role, phone };
      await saveDemoUser(user);
      await tokens.save("demo-token");
      return { user, isNewUser: !user.name };
    },
    me: async () => {
      const u = await getDemoUser();
      if (!u) throw new Error("No session");
      return u;
    },
    register: async (p) => {
      const u = { ...(await getDemoUser())!, ...p, referral_code: "PAH" + uid().slice(0, 5).toUpperCase() };
      delete (u as any).phone_confirm;
      await saveDemoUser(u);
      return u;
    },
    updateProfile: async (p) => {
      const u = { ...(await getDemoUser())!, ...p };
      await saveDemoUser(u);
      return u;
    },
    logout: async () => {
      await tokens.clear();
      await storage.removeItem(DEMO_SESSION_KEY);
    },
  },
  catalog: {
    vehicleCategories: async () => (await wait(250), categories),
    // Sample landmarks exist only for Bankura; elsewhere we return nothing until the Places API is connected.
    nearbyPlaces: async (loc) => {
      await wait(250);
      if (!loc) return [];
      return km(loc, demoPlaces[0]) < 30 ? demoPlaces.slice(0, 6) : [];
    },
    searchPlaces: async (q) => {
      await wait(250);
      const s = q.toLowerCase();
      const hits = demoPlaces.filter((p) => p.name.toLowerCase().includes(s) || p.address?.toLowerCase().includes(s));
      return s.includes("kol") || s.includes("howrah") ? [kolkata, ...hits] : hits;
    },
    checkServiceArea: async (p) => {
      await wait(200);
      return p.lng > 88.1 && p.lat < 22.8
        ? { serviceable: false, message: "Pahuncho is not available in Kolkata. We serve selected towns of West Bengal." }
        : { serviceable: true, city: "Bankura" };
    },
    rentalServices: async () => [
      { id: "r-car", type: "car", title: "Car Rental", description: "Hourly or full-day car with driver for family trips.", enabled: false },
      { id: "r-truck", type: "truck", title: "Truck / Mini-truck Rental", description: "Move goods, furniture or shop stock within town.", enabled: false },
      { id: "r-bike", type: "bike", title: "Bike Rental", description: "Self-ride bikes by the day.", enabled: false },
    ],
    rentalInquiry: async () => (await wait(600), { inquiry_id: "demo-" + uid(), message: "Demo inquiry recorded locally. No team will be notified." }),
    support: async () => ({
      phone: undefined,
      whatsapp: undefined,
      email: undefined,
      faqs: [
        { q: "How do I book a Toto?", a: "Choose your destination, pick E-Rickshaw / Toto, check the fare and press & hold to confirm." },
        { q: "What is the pickup OTP?", a: "When your driver arrives, share the 4-digit OTP shown in the app so they can start your ride." },
        { q: "Where is Pahuncho available?", a: "Selected cities and towns of West Bengal, excluding Kolkata." },
        { q: "How do I pay?", a: "Pay the final fare shown in the app directly to the driver. More payment options are coming soon." },
      ],
    }),
    legal: async (type) => ({
      title: type === "privacy" ? "Privacy Policy" : "Terms & Conditions",
      updated_at: now(),
      body: "DEMO PLACEHOLDER — the official document will be loaded from the Pahuncho backend. This text is not a legal document.",
    }),
  },
  rides: {
    estimate: async (p) => {
      await wait(600);
      const d = km(p.pickup, p.drop);
      const fare = Math.round(20 + d * 12);
      return {
        estimate_id: "est-" + uid(), category_id: p.category_id, mode: p.mode, distance_km: +d.toFixed(1),
        duration_min: Math.round(d * 4 + 3), pickup_eta_min: 4, fare, fare_min: fare, fare_max: Math.round(fare * 1.2),
        currency: "INR", expires_at: new Date(Date.now() + 600000).toISOString(),
      };
    },
    create: async (p) => {
      await wait(500);
      const r: T.Ride = {
        id: "demo-" + uid(), booking_code: "PH-DEMO-" + Math.floor(1000 + Math.random() * 8999),
        status: p.scheduled_for ? "scheduled" : "searching", pickup: p.pickup, drop: p.drop, category_id: p.category_id,
        category_name: categories.find((c) => c.id === p.category_id)?.name, mode: p.mode, scheduled_for: p.scheduled_for ?? null,
        estimated_fare: p.selected_fare ?? 0, payment_status: "pending", payment_method: "cash", created_at: now(),
        distance_km: +km(p.pickup, p.drop).toFixed(1), is_demo: true,
      };
      rides.unshift(r);
      if (!p.scheduled_for) runDemoLifecycle(r);
      return { ...r };
    },
    // Preview only: operating-hours hint, not live driver supply.
    scheduleAvailability: async (p) => {
      await wait(250);
      const h = new Date(p.when).getHours();
      return h >= 6 && h < 21
        ? { status: "available" as const, message: "E-Rickshaws usually run at this time (preview). Pahuncho confirms your driver before pickup." }
        : { status: "limited" as const, message: "Fewer E-Rickshaws run at this hour (preview). Pahuncho will confirm availability." };
    },
    get: async (id) => {
      const r = rides.find((x) => x.id === id);
      if (!r) throw new Error("Ride not found");
      return { ...r };
    },
    list: async (bucket) => {
      await wait(300);
      const map: Record<T.RideBucket, T.RideStatus[]> = {
        current: ["searching", "driver_assigned", "driver_arriving", "driver_arrived", "in_progress"],
        upcoming: ["scheduled"],
        completed: ["completed"],
        cancelled: ["cancelled", "no_driver_found"],
      };
      return rides.filter((r) => map[bucket].includes(r.status)).map((r) => ({ ...r }));
    },
    cancelReasons: async () => [
      { id: "wait", label: "Driver is taking too long" },
      { id: "plans", label: "Changed my plans" },
      { id: "wrong", label: "Wrong pickup location" },
      { id: "other_ride", label: "Found another ride" },
      { id: "other", label: "Other" },
    ],
    cancelPreview: async (id) => {
      const r = rides.find((x) => x.id === id);
      return r && ["in_progress", "completed", "cancelled"].includes(r.status)
        ? { eligible: false, charge: 0, message: "This ride can no longer be cancelled." }
        : { eligible: true, charge: 0, message: "No cancellation charge (demo)." };
    },
    cancel: async (id, reason_id) => {
      const r = rides.find((x) => x.id === id)!;
      Object.assign(r, { status: "cancelled", cancel_reason: reason_id, cancellation_charge: 0 });
      emitRide(r);
      return { ...r };
    },
    rate: async (id, p) => {
      const r = rides.find((x) => x.id === id);
      if (r) r.rating = p.stars;
      return { ok: true };
    },
    receipt: async (id) => {
      const r = rides.find((x) => x.id === id)!;
      const total = r.final_fare ?? r.estimated_fare;
      return { booking_code: r.booking_code, lines: r.fare_breakdown ?? [{ label: "Trip fare (sample)", amount: total }], total,
        payment_status: r.payment_status, issued_at: r.created_at };
    },
  },
  promos: {
    offers: async () => [
      { id: "o1", code: "PAHUNCHO10", title: "10% off your first Toto ride", description: "Sample offer for preview.",
        discount_text: "10% OFF", valid_until: new Date(Date.now() + 86400000 * 30).toISOString(), terms: "Demo only." },
      { id: "o2", code: "GREEN5", title: "₹5 off on E-Rickshaw rides", description: "Sample offer for preview.",
        discount_text: "₹5 OFF", valid_until: new Date(Date.now() + 86400000 * 10).toISOString() },
    ],
    validateCoupon: async (code) => {
      await wait(400);
      return ["PAHUNCHO10", "GREEN5"].includes(code.toUpperCase())
        ? { valid: true, discount: code.toUpperCase() === "GREEN5" ? 5 : 4, message: "Coupon applied (demo)" }
        : { valid: false, discount: 0, message: "This coupon is not valid." };
    },
    referral: async () => {
      const u = await getDemoUser();
      const code = u?.referral_code ?? "PAHDEMO";
      return { code, total_rewards: 0, history: [],
        share_message: `Ride with Pahuncho — Safar Aapka, Pahunch Humari! Use my code ${code} when you sign up.` };
    },
  },
  voice: { transcribeUrl: () => "" },
  driver: {
    profile: async () => (await wait(250), getDemoDriver()),
    register: async (p) => {
      const d = await getDemoDriver();
      return saveDemoDriver({ ...d, name: p.name, city: p.city, vehicle: p.vehicle, status: "pending_documents" });
    },
    uploadDocument: async (type, file) => {
      await wait(700);
      const d = await getDemoDriver();
      const doc: T.DriverDocument = { type, status: "uploaded", url: file.uri };
      d.documents = d.documents.map((x) => (x.type === type ? doc : x));
      await saveDemoDriver(d);
      return doc;
    },
    submitKyc: async () => {
      const d = await getDemoDriver();
      return saveDemoDriver({ ...d, status: "under_review" });
    },
    setOnline: async (online) => {
      const d = await getDemoDriver();
      onlineSince = online ? Date.now() : 0;
      if (!online) pendingRequest = null;
      return saveDemoDriver({ ...d, is_online: online });
    },
    requests: async () => {
      if (!onlineSince || driverRide) return [];
      if (!pendingRequest && Date.now() - onlineSince > 4000) {
        pendingRequest = {
          id: "rq-" + uid(), ride_id: "dr-" + uid(), pickup: demoPlaces[0], drop: demoPlaces[2], distance_km: 1.8,
          estimated_fare: 42, pickup_distance_km: 0.6, passenger_name: "Sample Passenger (Demo)",
          expires_at: new Date(Date.now() + 30000).toISOString(),
        };
      }
      if (pendingRequest && new Date(pendingRequest.expires_at).getTime() < Date.now()) {
        pendingRequest = null;
        onlineSince = Date.now();
      }
      return pendingRequest ? [pendingRequest] : [];
    },
    accept: async (id) => {
      await wait(400);
      const rq = pendingRequest!;
      if (!rq || rq.id !== id) throw new Error("This request has expired.");
      pendingRequest = null;
      driverRide = {
        id: rq.ride_id, booking_code: "PH-DEMO-" + Math.floor(1000 + Math.random() * 8999), status: "driver_assigned",
        pickup: rq.pickup, drop: rq.drop, category_id: "toto", category_name: "E-Rickshaw / Toto", mode: "private",
        estimated_fare: rq.estimated_fare, payment_status: "pending", payment_method: "cash", created_at: now(),
        distance_km: rq.distance_km, passenger: { name: rq.passenger_name, phone: "+910000000000" }, is_demo: true,
      };
      return { ...driverRide };
    },
    reject: async () => {
      pendingRequest = null;
      onlineSince = Date.now();
      return { ok: true };
    },
    activeRide: async () => (driverRide ? { ...driverRide } : null),
    arrived: async () => {
      await wait(400);
      driverRide!.status = "driver_arrived";
      return { ...driverRide! };
    },
    startWithOtp: async (_id, otp) => {
      await wait(700);
      if (otp !== "4821") throw new Error("Incorrect OTP. (Demo passenger OTP is 4821)");
      driverRide!.status = "in_progress";
      return { ...driverRide! };
    },
    complete: async () => {
      await wait(600);
      const r = { ...driverRide!, status: "completed" as const, final_fare: driverRide!.estimated_fare,
        fare_breakdown: [{ label: "Trip fare (sample)", amount: driverRide!.estimated_fare }] };
      driverHistory.unshift(r);
      driverRide = null;
      onlineSince = Date.now();
      return r;
    },
    rides: async () => driverHistory.map((r) => ({ ...r })),
    earnings: async () => {
      const total = driverHistory.reduce((s, r) => s + (r.final_fare ?? 0), 0);
      return { today: total, week: total, month: total, trips_today: driverHistory.length, commission_rate: 0.1,
        commission_amount: Math.round(total * 0.1), net_payable: Math.round(total * 0.9), payouts: [] };
    },
    simulateApproval: async () => {
      const d = await getDemoDriver();
      return saveDemoDriver({ ...d, status: "approved" });
    },
  },
};

const driverHistory: T.DriverRide[] = [];

// Demo passenger: once the driver "verifies" OTP (simulated after 6s at pickup), move to in_progress → completed.
export function demoAdvanceAfterArrival(rideId: string) {
  const r = rides.find((x) => x.id === rideId);
  if (!r || r.status !== "driver_arrived") return;
  setTimeout(() => {
    if (r.status !== "driver_arrived") return;
    Object.assign(r, { status: "in_progress", pickup_otp: null });
    emitRide(r);
    let step = 0;
    const iv = setInterval(() => {
      if (r.status !== "in_progress") return clearInterval(iv);
      step++;
      const f = Math.min(1, step / 6);
      emitLoc(r, { lat: r.pickup.lat + (r.drop.lat - r.pickup.lat) * f, lng: r.pickup.lng + (r.drop.lng - r.pickup.lng) * f });
      if (f >= 1) {
        clearInterval(iv);
        Object.assign(r, { status: "completed", final_fare: r.estimated_fare,
          fare_breakdown: [{ label: "Trip fare (sample)", amount: r.estimated_fare }], payment_status: "pending" });
        emitRide(r);
      }
    }, 1500);
  }, 6000);
}
