-- migrate:up

-- btree_gist permite combinar "misma cancha" (=) con "horarios que se pisan" (&&)
-- en una sola restricción de exclusión.
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE bookings (
    id           uuid PRIMARY KEY DEFAULT uuidv7(),
    court_id     uuid NOT NULL REFERENCES courts (id) ON DELETE RESTRICT,
    user_id      uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    starts_at    timestamptz NOT NULL,
    ends_at      timestamptz NOT NULL,
    -- Copia del precio al reservar: si después cambia la tarifa, esta reserva no.
    total_price  numeric(10, 2) NOT NULL CHECK (total_price >= 0),
    status       text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
    created_at   timestamptz NOT NULL DEFAULT now(),
    cancelled_at timestamptz,

    CONSTRAINT bookings_valid_range CHECK (ends_at > starts_at),
    CONSTRAINT bookings_cancelled_at_matches_status
        CHECK ((status = 'cancelled') = (cancelled_at IS NOT NULL)),

    -- Regla central: una cancha no puede tener dos reservas confirmadas que se pisen.
    -- '[)' incluye el inicio y excluye el final: 18-19 y 19-20 son compatibles.
    CONSTRAINT bookings_no_overlap EXCLUDE USING gist (
        court_id WITH =,
        tstzrange(starts_at, ends_at, '[)') WITH &&
    ) WHERE (status = 'confirmed')
);

-- Para la pantalla "mis reservas".
CREATE INDEX bookings_user_id_starts_at_idx ON bookings (user_id, starts_at DESC);
-- Para la vista del administrador "reservas del día".
CREATE INDEX bookings_starts_at_idx ON bookings (starts_at);

-- migrate:down

DROP TABLE bookings;
DROP EXTENSION btree_gist;
