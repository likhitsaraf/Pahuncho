// LIVE implementation — talks only to the external Pahuncho backend (EXPO_PUBLIC_PAHUNCHO_API_URL).
// Paths/payloads are documented in /app/docs/API_CONTRACTS.md and must be confirmed against the backend OpenAPI.
import { request, upload, tokens } from "./http";
import { config } from "../config";
import type * as T from "../types";

export const liveApi = {
  auth: {
    requestOtp: (phone: string, role: T.Role) =>
      request<{ request_id: string; resend_after_sec: number }>("/v1/auth/otp/request", { method: "POST", body: { phone, role } }),
    verifyOtp: async (phone: string, code: string, request_id: string, role: T.Role) => {
      const d = await request<{ access_token: string; refresh_token: string; user: T.User; is_new_user: boolean }>(
        "/v1/auth/otp/verify",
        { method: "POST", body: { phone, code, request_id, role } },
      );
      await tokens.save(d.access_token, d.refresh_token);
      return { user: d.user, isNewUser: d.is_new_user };
    },
    me: () => request<T.User>("/v1/me"),
    register: (p: { name: string; email?: string; gender?: "male" | "female" }) =>
      request<T.User>("/v1/me/register", { method: "POST", body: p }),
    updateProfile: (p: Partial<T.User>) => request<T.User>("/v1/me", { method: "PATCH", body: p }),
    logout: async () => {
      try {
        await request("/v1/auth/logout", { method: "POST" });
      } catch {}
      await tokens.clear();
    },
  },
  maps: {
    computeRoute: (origin: T.LatLng, destination: T.LatLng) =>
      request<T.RouteResult>("/v1/routes/compute", { method: "POST", body: { origin, destination } }),
  },
  catalog: {
    vehicleCategories: () => request<T.VehicleCategory[]>("/v1/vehicle-categories"),
    nearbyPlaces: (loc?: T.LatLng) => request<T.Place[]>("/v1/places/nearby", { query: loc }),
    searchPlaces: (q: string, loc?: T.LatLng) => request<T.Place[]>("/v1/places/search", { query: { q, ...loc } }),
    checkServiceArea: (p: T.LatLng & { city?: string }) => request<T.ServiceAreaResult>("/v1/service-area/check", { method: "POST", body: p }),
    rentalServices: () => request<T.RentalService[]>("/v1/rentals/services"),
    rentalInquiry: (p: { service_id: string; pickup: string; start_at: string; duration: string; notes?: string }) =>
      request<{ inquiry_id: string; message: string }>("/v1/rentals/inquiries", { method: "POST", body: p }),
    support: () => request<T.SupportInfo>("/v1/support"),
    legal: (type: "privacy" | "terms") => request<{ title: string; updated_at: string; body: string }>(`/v1/content/${type}`),
  },
  rides: {
    estimate: (p: { pickup: T.Place; drop: T.Place; category_id: string; mode: T.RideMode; scheduled_for?: string | null }) =>
      request<T.FareEstimate>("/v1/fares/estimate", { method: "POST", body: p }),
    create: (p: {
      estimate_id: string;
      pickup: T.Place;
      drop: T.Place;
      category_id: string;
      mode: T.RideMode;
      scheduled_for?: string | null;
      coupon_code?: string;
      payment_method: "cash";
      selected_fare?: number;
    }) => request<T.Ride>("/v1/rides", { method: "POST", body: p }),
    get: (id: string) => request<T.Ride>(`/v1/rides/${id}`),
    scheduleAvailability: (p: { when: string; category_id: string; pickup?: T.Place }) =>
      request<{ status: "available" | "limited" | "unavailable" | "unknown"; message: string }>("/v1/rides/schedule-availability", {
        method: "POST", body: { scheduled_for: p.when, category_id: p.category_id, pickup: p.pickup },
      }),
    list: (bucket: T.RideBucket) => request<T.Ride[]>("/v1/rides", { query: { bucket } }),
    cancelReasons: () => request<T.CancelReason[]>("/v1/rides/cancel-reasons"),
    cancelPreview: (id: string) => request<T.CancelPreview>(`/v1/rides/${id}/cancel-preview`),
    cancel: (id: string, reason_id: string, note?: string) =>
      request<T.Ride>(`/v1/rides/${id}/cancel`, { method: "POST", body: { reason_id, note } }),
    rate: (id: string, p: { stars: number; comment?: string; tip?: number }) =>
      request<{ ok: boolean }>(`/v1/rides/${id}/rating`, { method: "POST", body: p }),
    receipt: (id: string) =>
      request<{ booking_code: string; lines: { label: string; amount: number }[]; total: number; payment_status: T.PaymentStatus; issued_at: string }>(
        `/v1/rides/${id}/receipt`,
      ),
  },
  promos: {
    offers: () => request<T.Offer[]>("/v1/offers"),
    validateCoupon: (code: string, estimate_id?: string) =>
      request<T.CouponResult>("/v1/coupons/validate", { method: "POST", body: { code, estimate_id } }),
    referral: () => request<T.Referral>("/v1/referrals/me"),
  },
  voice: {
    transcribeUrl: () => `${config.apiUrl}/v1/voice/transcribe`,
  },
  driver: {
    profile: () => request<T.DriverProfile>("/v1/driver/me"),
    register: (p: {
      name: string;
      city: string;
      address: string;
      emergency_contact: string;
      vehicle: { type: T.VehicleCode; number: string; model?: string; color?: string };
    }) => request<T.DriverProfile>("/v1/driver/register", { method: "POST", body: p }),
    uploadDocument: (type: T.DriverDocType, file: { uri: string; name: string; type: string }) =>
      upload<T.DriverDocument>("/v1/driver/documents", file, { doc_type: type }),
    submitKyc: () => request<T.DriverProfile>("/v1/driver/kyc/submit", { method: "POST" }),
    setOnline: (online: boolean, loc?: T.LatLng) =>
      request<T.DriverProfile>("/v1/driver/availability", { method: "POST", body: { online, ...loc } }),
    requests: () => request<T.RideRequest[]>("/v1/driver/ride-requests"),
    accept: (id: string) => request<T.DriverRide>(`/v1/driver/ride-requests/${id}/accept`, { method: "POST" }),
    reject: (id: string) => request<{ ok: boolean }>(`/v1/driver/ride-requests/${id}/reject`, { method: "POST" }),
    activeRide: () => request<T.DriverRide | null>("/v1/driver/rides/active"),
    arrived: (rideId: string) => request<T.DriverRide>(`/v1/driver/rides/${rideId}/arrived`, { method: "POST" }),
    startWithOtp: (rideId: string, otp: string) =>
      request<T.DriverRide>(`/v1/driver/rides/${rideId}/start`, { method: "POST", body: { otp } }),
    complete: (rideId: string) => request<T.DriverRide>(`/v1/driver/rides/${rideId}/complete`, { method: "POST" }),
    rides: () => request<T.DriverRide[]>("/v1/driver/rides"),
    earnings: () => request<T.Earnings>("/v1/driver/earnings"),
    simulateApproval: async (): Promise<T.DriverProfile> => {
      throw new Error("Approval is done by Pahuncho admins.");
    },
  },
};

export type Api = typeof liveApi;
