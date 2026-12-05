-- Pahuncho initial catalog and service-area configuration.
-- This migration is committed for review; it has NOT been applied to Neon.
-- Re-runnable seed statements preserve existing admin-managed settings.

INSERT INTO service_areas (name, normalized_name, state, country, enabled)
VALUES
    ('Bankura', 'bankura', 'West Bengal', 'India', TRUE),
    ('Durgapur', 'durgapur', 'West Bengal', 'India', TRUE),
    ('Purulia', 'purulia', 'West Bengal', 'India', TRUE),
    ('Jalpaiguri', 'jalpaiguri', 'West Bengal', 'India', TRUE),
    ('Jhatipadi', 'jhatipadi', 'West Bengal', 'India', TRUE),
    ('Kharagpur', 'kharagpur', 'West Bengal', 'India', TRUE),
    ('Bishnupur', 'bishnupur', 'West Bengal', 'India', TRUE),
    ('Bardhaman', 'bardhaman', 'West Bengal', 'India', TRUE),
    ('Midnapore', 'midnapore', 'West Bengal', 'India', TRUE),
    ('Raniganj', 'raniganj', 'West Bengal', 'India', TRUE)
ON CONFLICT (normalized_name) DO UPDATE
SET name = EXCLUDED.name,
    state = EXCLUDED.state,
    country = EXCLUDED.country;

-- Toto is the only launch vehicle category; private and shared ride modes
-- are enabled on this category. Future vehicle categories remain disabled.
INSERT INTO vehicle_categories
    (code, name, capacity, enabled, private_enabled, shared_enabled)
VALUES
    ('toto', 'E-Rickshaw', 4, TRUE, TRUE, TRUE),
    ('car', 'Car', 4, FALSE, FALSE, FALSE),
    ('bike', 'Bike', 1, FALSE, FALSE, FALSE),
    ('bus', 'Bus', 30, FALSE, FALSE, FALSE)
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name,
    capacity = EXCLUDED.capacity,
    enabled = EXCLUDED.enabled,
    private_enabled = EXCLUDED.private_enabled,
    shared_enabled = EXCLUDED.shared_enabled;
