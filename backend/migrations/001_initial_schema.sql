-- Pahuncho initial PostgreSQL schema.
-- Apply through a migration workflow; do not run ad-hoc against production.
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role TEXT NOT NULL CHECK (role IN ('passenger', 'driver', 'admin')),
    phone_e164 TEXT NOT NULL UNIQUE,
    full_name TEXT,
    email TEXT,
    gender TEXT CHECK (gender IN ('male', 'female', 'other')),
    profile_photo_url TEXT,
    referral_code TEXT UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE otp_challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_e164 TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('passenger', 'driver')),
    code_hash TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_otp_phone_created ON otp_challenges(phone_e164, created_at DESC);

CREATE TABLE refresh_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    device_label TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_refresh_sessions_user ON refresh_sessions(user_id);

CREATE TABLE vehicle_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE CHECK (code IN ('toto', 'shared_auto', 'car', 'bike', 'bus')),
    name TEXT NOT NULL,
    capacity SMALLINT NOT NULL CHECK (capacity > 0),
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    private_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    shared_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE service_areas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    normalized_name TEXT NOT NULL UNIQUE,
    state TEXT NOT NULL DEFAULT 'West Bengal',
    country TEXT NOT NULL DEFAULT 'India',
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    boundary_geojson JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE driver_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    city_area_id UUID REFERENCES service_areas(id),
    address TEXT,
    emergency_contact TEXT,
    vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('toto', 'shared_auto', 'car', 'bike', 'bus')),
    vehicle_number TEXT NOT NULL,
    vehicle_model TEXT,
    vehicle_color TEXT,
    kyc_status TEXT NOT NULL DEFAULT 'pending_documents'
      CHECK (kyc_status IN ('pending_documents', 'under_review', 'approved', 'rejected', 'suspended')),
    rejection_reason TEXT,
    is_online BOOLEAN NOT NULL DEFAULT FALSE,
    is_available BOOLEAN NOT NULL DEFAULT FALSE,
    rating NUMERIC(3,2) NOT NULL DEFAULT 5.00 CHECK (rating >= 0 AND rating <= 5),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_driver_area_online ON driver_profiles(city_area_id, is_online, kyc_status);

CREATE TABLE driver_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID NOT NULL REFERENCES driver_profiles(id) ON DELETE CASCADE,
    doc_type TEXT NOT NULL CHECK (doc_type IN ('driving_license', 'aadhaar', 'vehicle_rc', 'insurance', 'permit', 'profile_photo')),
    file_url TEXT NOT NULL,
    review_status TEXT NOT NULL DEFAULT 'uploaded' CHECK (review_status IN ('uploaded', 'approved', 'rejected')),
    rejection_reason TEXT,
    reviewed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(driver_id, doc_type)
);

CREATE TABLE driver_payout_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID NOT NULL REFERENCES driver_profiles(id) ON DELETE CASCADE,
    account_holder_name TEXT,
    bank_name TEXT,
    account_number_encrypted TEXT,
    ifsc_code TEXT,
    upi_id TEXT,
    verification_status TEXT NOT NULL DEFAULT 'pending'
      CHECK (verification_status IN ('pending', 'verified', 'rejected')),
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_payout_accounts_driver ON driver_payout_accounts(driver_id);

CREATE TABLE fare_estimates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    passenger_id UUID NOT NULL REFERENCES users(id),
    pickup JSONB NOT NULL,
    dropoff JSONB NOT NULL,
    category_id UUID NOT NULL REFERENCES vehicle_categories(id),
    ride_mode TEXT NOT NULL CHECK (ride_mode IN ('private', 'shared')),
    distance_km NUMERIC(8,2) NOT NULL CHECK (distance_km > 0),
    duration_min INTEGER NOT NULL CHECK (duration_min >= 0),
    fare_paise BIGINT NOT NULL CHECK (fare_paise >= 0),
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE rides (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_code TEXT NOT NULL UNIQUE,
    passenger_id UUID NOT NULL REFERENCES users(id),
    driver_id UUID REFERENCES driver_profiles(id),
    pickup JSONB NOT NULL,
    dropoff JSONB NOT NULL,
    category_id UUID NOT NULL REFERENCES vehicle_categories(id),
    ride_mode TEXT NOT NULL CHECK (ride_mode IN ('private', 'shared')),
    status TEXT NOT NULL DEFAULT 'searching'
      CHECK (status IN ('scheduled', 'searching', 'driver_assigned', 'driver_arriving', 'driver_arrived', 'in_progress', 'completed', 'cancelled', 'no_driver_found')),
    scheduled_for TIMESTAMPTZ,
    distance_km NUMERIC(8,2),
    estimated_fare_paise BIGINT NOT NULL CHECK (estimated_fare_paise >= 0),
    final_fare_paise BIGINT CHECK (final_fare_paise >= 0),
    payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'upi', 'card')),
    payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
    pickup_otp_hash TEXT,
    accepted_at TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    cancel_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_rides_passenger_created ON rides(passenger_id, created_at DESC);
CREATE INDEX idx_rides_driver_status ON rides(driver_id, status);
CREATE INDEX idx_rides_search ON rides(status, scheduled_for, created_at);

CREATE TABLE ride_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ride_id UUID NOT NULL REFERENCES rides(id) ON DELETE CASCADE,
    actor_user_id UUID REFERENCES users(id),
    event_type TEXT NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_ride_events_ride_created ON ride_events(ride_id, created_at);

CREATE TABLE driver_locations (
    driver_id UUID PRIMARY KEY REFERENCES driver_profiles(id) ON DELETE CASCADE,
    latitude NUMERIC(10,7) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude NUMERIC(10,7) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    heading NUMERIC(6,2),
    accuracy_m NUMERIC(8,2),
    recorded_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE driver_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID NOT NULL REFERENCES driver_profiles(id),
    plan_code TEXT NOT NULL DEFAULT 'standard_30d',
    amount_paise BIGINT NOT NULL DEFAULT 16500 CHECK (amount_paise = 16500),
    duration_days SMALLINT NOT NULL DEFAULT 30 CHECK (duration_days = 30),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'expired', 'cancelled', 'refunded')),
    starts_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_driver_subscriptions_active ON driver_subscriptions(driver_id, status, expires_at DESC);

CREATE TABLE payment_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    ride_id UUID REFERENCES rides(id),
    subscription_id UUID REFERENCES driver_subscriptions(id),
    purpose TEXT NOT NULL CHECK (purpose IN ('driver_subscription', 'ride_payment', 'refund')),
    provider TEXT,
    provider_order_id TEXT UNIQUE,
    provider_payment_id TEXT UNIQUE,
    amount_paise BIGINT NOT NULL CHECK (amount_paise >= 0),
    currency TEXT NOT NULL DEFAULT 'INR',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'successful', 'failed', 'refunded')),
    idempotency_key TEXT UNIQUE,
    provider_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (NOT (ride_id IS NOT NULL AND subscription_id IS NOT NULL))
);
CREATE INDEX idx_payments_user_created ON payment_transactions(user_id, created_at DESC);

CREATE TABLE driver_earnings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID NOT NULL REFERENCES driver_profiles(id),
    ride_id UUID NOT NULL UNIQUE REFERENCES rides(id),
    gross_amount_paise BIGINT NOT NULL CHECK (gross_amount_paise >= 0),
    platform_commission_paise BIGINT NOT NULL DEFAULT 0 CHECK (platform_commission_paise = 0),
    net_amount_paise BIGINT NOT NULL CHECK (net_amount_paise >= 0),
    payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'upi', 'card')),
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_driver_earnings_driver_date ON driver_earnings(driver_id, recorded_at DESC);

CREATE TABLE driver_payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID NOT NULL REFERENCES driver_profiles(id),
    payout_account_id UUID REFERENCES driver_payout_accounts(id),
    amount_paise BIGINT NOT NULL CHECK (amount_paise >= 0),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'paid', 'failed')),
    provider_reference TEXT,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE ride_ratings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ride_id UUID NOT NULL UNIQUE REFERENCES rides(id),
    passenger_id UUID NOT NULL REFERENCES users(id),
    driver_id UUID NOT NULL REFERENCES driver_profiles(id),
    stars SMALLINT NOT NULL CHECK (stars BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
