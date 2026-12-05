// Frontend integration types. These mirror the contracts in /app/docs/API_CONTRACTS.md.
export type Role = "passenger" | "driver";
export type VehicleCode = "toto" | "shared_auto" | "car" | "bike" | "bus";
export type RideMode = "private" | "shared";

export type User = {
  id: string;
  role: Role;
  phone: string;
  name?: string;
  email?: string;
  gender?: "male" | "female";
  referral_code?: string;
};

export type LatLng = { lat: number; lng: number };

export type RouteResult = {
  distance_meters: number;
  duration_seconds: number;
  encoded_polyline: string;
};

export type Place = LatLng & {
  id: string;
  name: string;
  address?: string;
  kind?: "station" | "college" | "market" | "bus_stand" | "hospital" | "landmark" | "current";
};

export type VehicleCategory = {
  id: string;
  code: VehicleCode;
  name: string;
  description?: string;
  capacity: number;
  enabled: boolean;
  modes: { mode: RideMode; enabled: boolean }[];
};

export type ServiceAreaResult = { serviceable: boolean; city?: string; message?: string };

export type FareEstimate = {
  estimate_id: string;
  category_id: string;
  mode: RideMode;
  distance_km: number;
  duration_min: number;
  pickup_eta_min: number;
  fare: number;
  fare_min?: number;
  fare_max?: number;
  currency: "INR";
  expires_at: string;
};

export type RideStatus =
  | "scheduled"
  | "searching"
  | "driver_assigned"
  | "driver_arriving"
  | "driver_arrived"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "no_driver_found";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export type DriverPublic = {
  id: string;
  name: string;
  phone: string;
  whatsapp?: string;
  vehicle_number: string;
  vehicle_model?: string;
  rating?: number;
  photo_url?: string;
  eta_min?: number;
  location?: LatLng & { heading?: number; updated_at: string };
};

export type Ride = {
  id: string;
  booking_code: string;
  status: RideStatus;
  pickup: Place;
  drop: Place;
  category_id: string;
  category_name?: string;
  mode: RideMode;
  scheduled_for?: string | null;
  estimated_fare: number;
  final_fare?: number | null;
  fare_breakdown?: { label: string; amount: number }[];
  payment_status: PaymentStatus;
  payment_method: "cash" | "upi" | "card";
  driver?: DriverPublic | null;
  pickup_otp?: string | null;
  distance_km?: number;
  created_at: string;
  cancel_reason?: string | null;
  cancellation_charge?: number | null;
  rating?: number | null;
  is_demo?: boolean;
};

export type RideBucket = "current" | "upcoming" | "completed" | "cancelled";

export type CancelReason = { id: string; label: string };
export type CancelPreview = { eligible: boolean; charge: number; message?: string };

export type Offer = {
  id: string;
  code: string;
  title: string;
  description: string;
  discount_text: string;
  valid_until: string;
  terms?: string;
};

export type CouponResult = { valid: boolean; discount: number; message: string };

export type Referral = {
  code: string;
  share_message: string;
  total_rewards: number;
  history: { id: string; name: string; status: "joined" | "completed_first_ride" | "rewarded"; reward: number; date: string }[];
};

export type RentalType = "car" | "truck" | "bike";
export type RentalService = { id: string; type: RentalType; title: string; description: string; enabled: boolean };

export type SupportInfo = { phone?: string; whatsapp?: string; email?: string; faqs: { q: string; a: string }[] };

export type DriverStatus =
  | "not_registered"
  | "pending_documents"
  | "under_review"
  | "approved"
  | "rejected"
  | "suspended";

export type DriverDocType = "driving_license" | "aadhaar" | "vehicle_rc" | "insurance" | "permit" | "profile_photo";

export type DriverDocument = {
  type: DriverDocType;
  status: "missing" | "uploaded" | "approved" | "rejected";
  url?: string;
  reason?: string;
};

export type DriverProfile = {
  id: string;
  name?: string;
  phone: string;
  status: DriverStatus;
  rejection_reason?: string;
  city?: string;
  vehicle?: { type: VehicleCode; number: string; model?: string; color?: string };
  documents: DriverDocument[];
  is_online: boolean;
  rating?: number;
};

export type RideRequest = {
  id: string;
  ride_id: string;
  pickup: Place;
  drop: Place;
  distance_km: number;
  estimated_fare: number;
  pickup_distance_km: number;
  passenger_name: string;
  expires_at: string;
};

export type DriverRide = Ride & { passenger: { name: string; phone: string; whatsapp?: string } };

export type Earnings = {
  today: number;
  week: number;
  month: number;
  trips_today: number;
  commission_rate: number;
  commission_amount: number;
  net_payable: number;
  payouts: { id: string; amount: number; status: "processing" | "paid" | "failed"; date: string; reference?: string }[];
};

export type RealtimeEvent =
  | { type: "ride.status"; ride: Ride }
  | { type: "driver.location"; location: LatLng & { heading?: number; updated_at: string } };
