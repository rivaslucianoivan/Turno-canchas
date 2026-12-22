-- Canchas de ejemplo. Se puede ejecutar varias veces sin duplicar datos.
INSERT INTO courts (name, sport, base_price, opens_at, closes_at, slot_minutes)
VALUES
    ('Fútbol 5 - Cancha 1', 'football', 40000, '10:00', '24:00', 60),
    ('Fútbol 5 - Cancha 2', 'football', 40000, '10:00', '24:00', 60),
    ('Pádel - Cancha 1',    'padel',    24000, '08:00', '23:00', 90),
    ('Pádel - Cancha 2',    'padel',    28000, '08:00', '23:00', 90)
ON CONFLICT (name) DO NOTHING;
