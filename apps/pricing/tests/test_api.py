"""Pruebas de la API: formato de la respuesta y rechazo de datos inválidos."""

import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

VALID_REQUEST = {
    "base_price": "40000.00",
    "starts_at": "2030-01-12T20:00:00-03:00",
    "booked_at": "2030-01-10T15:00:00-03:00",
}


def test_health():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_quote_returns_the_total_and_its_breakdown():
    response = client.post("/v1/quotes", json=VALID_REQUEST)

    assert response.status_code == 200
    assert response.json() == {
        "base_price": "40000.00",
        "adjustments": [
            {"code": "peak_hours", "percent": 25, "amount": "10000.00"},
            {"code": "weekend", "percent": 15, "amount": "6000.00"},
        ],
        "total_price": "56000.00",
    }


def test_prices_always_have_two_decimals():
    request = {**VALID_REQUEST, "base_price": 40000, "starts_at": "2030-01-11T15:00:00-03:00"}

    body = client.post("/v1/quotes", json=request).json()

    assert (body["base_price"], body["total_price"]) == ("40000.00", "40000.00")


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("base_price", "-1"),
        ("base_price", "10.999"),
        ("base_price", "gratis"),
        ("starts_at", "2030-01-12T20:00:00"),
        ("starts_at", "2030-01-09T20:00:00-03:00"),
        ("unknown_field", "x"),
    ],
    ids=[
        "precio_negativo",
        "mas_de_dos_decimales",
        "precio_no_numerico",
        "fecha_sin_zona_horaria",
        "turno_anterior_a_la_reserva",
        "campo_desconocido",
    ],
)
def test_invalid_data_is_rejected(field: str, value: str):
    response = client.post("/v1/quotes", json={**VALID_REQUEST, field: value})

    assert response.status_code == 422


@pytest.mark.parametrize("field", ["base_price", "starts_at", "booked_at"])
def test_all_fields_are_required(field: str):
    request = {key: value for key, value in VALID_REQUEST.items() if key != field}

    assert client.post("/v1/quotes", json=request).status_code == 422


def test_batch_keeps_the_order_of_the_slots():
    weekend_peak, weekday = "2030-01-12T20:00:00-03:00", "2030-01-11T15:00:00-03:00"
    request = {**VALID_REQUEST, "starts_at": [weekend_peak, weekday]}

    response = client.post("/v1/quotes/batch", json=request)

    assert response.status_code == 200
    totals = [quote["total_price"] for quote in response.json()["quotes"]]
    assert totals == ["56000.00", "40000.00"]


@pytest.mark.parametrize(
    "starts_at",
    [
        [],
        ["2030-01-12T20:00:00-03:00"] * 101,
        ["2030-01-12T20:00:00-03:00", "2030-01-09T20:00:00-03:00"],
    ],
    ids=["vacio", "demasiados", "uno_anterior_a_la_reserva"],
)
def test_invalid_batch_is_rejected(starts_at: list[str]):
    response = client.post("/v1/quotes/batch", json={**VALID_REQUEST, "starts_at": starts_at})

    assert response.status_code == 422
