-- migrate:up

-- citext: texto que no distingue mayúsculas, para que Ana@x.com y ana@x.com
-- no puedan ser dos cuentas distintas.
CREATE EXTENSION IF NOT EXISTS citext;

CREATE TABLE users (
    id            uuid PRIMARY KEY DEFAULT uuidv7(),
    email         citext NOT NULL UNIQUE,
    full_name     text NOT NULL CHECK (length(trim(full_name)) > 0),
    -- Nunca se guarda la contraseña, solo su hash.
    password_hash text NOT NULL,
    role          text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
    created_at    timestamptz NOT NULL DEFAULT now()
);

-- migrate:down

DROP TABLE users;
DROP EXTENSION citext;
