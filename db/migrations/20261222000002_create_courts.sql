-- migrate:up

CREATE TABLE courts (
    id           uuid PRIMARY KEY DEFAULT uuidv7(),
    name         text NOT NULL UNIQUE CHECK (length(trim(name)) > 0),
    sport        text NOT NULL CHECK (sport IN ('football', 'padel')),
    -- numeric y no float: con dinero no se aceptan errores de redondeo.
    base_price   numeric(10, 2) NOT NULL CHECK (base_price >= 0),
    -- Hora local del complejo. Se admite '24:00' como cierre a medianoche.
    opens_at     time NOT NULL,
    closes_at    time NOT NULL,
    slot_minutes integer NOT NULL CHECK (slot_minutes IN (60, 90, 120)),
    -- Una cancha con reservas no se borra: se desactiva y conserva el historial.
    is_active    boolean NOT NULL DEFAULT true,
    created_at   timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT courts_valid_hours CHECK (closes_at > opens_at)
);

-- migrate:down

DROP TABLE courts;
