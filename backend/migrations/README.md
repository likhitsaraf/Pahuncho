# Database migrations

SQL files are ordered, versioned schema changes. Apply them using a migration runner/controlled deployment after reviewing the target Neon branch. Do not run these files automatically at API startup.

- `001_initial_schema.sql`: core identity, OTP/session, service area, vehicle, KYC, ride, tracking, subscription, payment, earnings, payout, and rating tables.\n- `002_catalog_service_areas.sql`: seeds the 10 confirmed West Bengal launch areas and enables the Toto category with private/shared modes; Car, Bike, and Bus are inserted as disabled future categories.

The initial subscription constraint stores ₹165 as 16,500 paise for exactly 30 days. It does not create any per-ride commission or weekly cash-collection ledger. Peak-hour/surge pricing is intentionally not part of this schema.
