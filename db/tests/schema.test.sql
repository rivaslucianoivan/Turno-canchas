-- Pruebas de las reglas que garantiza la base de datos.
-- Todo corre en una transacción que termina en ROLLBACK: no deja datos.
\set QUIET on
BEGIN;

-- Ejecuta una sentencia que DEBE fallar por la restricción indicada.
CREATE FUNCTION pg_temp.expect_violation(test_name text, expected_constraint text, statement text)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
    actual_constraint text;
BEGIN
    BEGIN
        EXECUTE statement;
    EXCEPTION WHEN integrity_constraint_violation THEN
        GET STACKED DIAGNOSTICS actual_constraint = CONSTRAINT_NAME;
        IF actual_constraint = expected_constraint THEN
            RAISE NOTICE 'OK    %', test_name;
            RETURN;
        END IF;
        RAISE EXCEPTION 'FALLO %: se esperaba % y actuó %',
            test_name, expected_constraint, actual_constraint;
    END;
    RAISE EXCEPTION 'FALLO %: la base aceptó datos inválidos', test_name;
END $$;

-- Ejecuta una sentencia que DEBE funcionar.
CREATE FUNCTION pg_temp.expect_ok(test_name text, statement text)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    EXECUTE statement;
    RAISE NOTICE 'OK    %', test_name;
EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'FALLO %: %', test_name, SQLERRM;
END $$;

-- Reserva de prueba: cancha + horario del 10/01/2030, hora de Argentina.
CREATE FUNCTION pg_temp.book(court text, from_time text, to_time text)
RETURNS void LANGUAGE sql AS $$
    INSERT INTO bookings (court_id, user_id, starts_at, ends_at, total_price)
    SELECT c.id, u.id,
           ('2030-01-10 ' || from_time || '-03')::timestamptz,
           ('2030-01-10 ' || to_time || '-03')::timestamptz,
           1000
    FROM courts c, users u
    WHERE c.name = court AND u.email = 'test@example.com';
$$;

INSERT INTO users (email, full_name, password_hash)
VALUES ('test@example.com', 'Usuario de prueba', 'no-es-un-hash-real');
INSERT INTO courts (name, sport, base_price, opens_at, closes_at, slot_minutes)
VALUES ('test-A', 'football', 1000, '10:00', '24:00', 60),
       ('test-B', 'football', 1000, '10:00', '24:00', 60);

\o /dev/null
SELECT pg_temp.expect_ok('acepta una reserva en un horario libre',
    $$SELECT pg_temp.book('test-A', '18:00', '19:00')$$);
SELECT pg_temp.expect_violation('rechaza el mismo horario en la misma cancha', 'bookings_no_overlap',
    $$SELECT pg_temp.book('test-A', '18:00', '19:00')$$);
SELECT pg_temp.expect_violation('rechaza un horario que se pisa en parte', 'bookings_no_overlap',
    $$SELECT pg_temp.book('test-A', '18:30', '19:30')$$);
SELECT pg_temp.expect_ok('acepta el turno que empieza cuando termina el otro',
    $$SELECT pg_temp.book('test-A', '19:00', '20:00')$$);
SELECT pg_temp.expect_ok('acepta el mismo horario en otra cancha',
    $$SELECT pg_temp.book('test-B', '18:00', '19:00')$$);

UPDATE bookings b SET status = 'cancelled', cancelled_at = now()
FROM courts c
WHERE c.id = b.court_id AND c.name = 'test-A' AND b.starts_at = '2030-01-10 18:00-03';
SELECT pg_temp.expect_ok('cancelar libera el horario',
    $$SELECT pg_temp.book('test-A', '18:00', '19:00')$$);

SELECT pg_temp.expect_violation('rechaza una reserva que termina antes de empezar', 'bookings_valid_range',
    $$SELECT pg_temp.book('test-B', '21:00', '20:00')$$);
SELECT pg_temp.expect_violation('rechaza cancelar sin fecha de cancelación', 'bookings_cancelled_at_matches_status',
    $$UPDATE bookings SET status = 'cancelled' WHERE status = 'confirmed'$$);
SELECT pg_temp.expect_violation('rechaza un email repetido aunque cambien las mayúsculas', 'users_email_key',
    $$INSERT INTO users (email, full_name, password_hash) VALUES ('TEST@example.com', 'Otro', 'x')$$);
SELECT pg_temp.expect_violation('rechaza una cancha que cierra antes de abrir', 'courts_valid_hours',
    $$INSERT INTO courts (name, sport, base_price, opens_at, closes_at, slot_minutes)
      VALUES ('test-C', 'padel', 1000, '20:00', '10:00', 90)$$);
SELECT pg_temp.expect_violation('impide borrar una cancha con reservas', 'bookings_court_id_fkey',
    $$DELETE FROM courts WHERE name = 'test-A'$$);
\o

ROLLBACK;
\echo Todas las pruebas de la base pasaron.
