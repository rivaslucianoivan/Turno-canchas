"""Capa HTTP: recibe el pedido, llama a las reglas de precio y devuelve la respuesta."""

from fastapi import FastAPI

from app.pricing import calculate_quote
from app.schemas import QuoteBatchRequest, QuoteBatchResponse, QuoteRequest, QuoteResponse

app = FastAPI(
    title="TurnoCancha - Servicio de precios",
    version="0.1.0",
)


@app.get("/health")
def health() -> dict[str, str]:
    """Indica que el servicio está en funcionamiento."""
    return {"status": "ok"}


@app.post("/v1/quotes")
def create_quote(request: QuoteRequest) -> QuoteResponse:
    """Calcula el precio de un turno y detalla cada ajuste. No guarda nada."""
    quote = calculate_quote(request.base_price, request.starts_at, request.booked_at)
    return QuoteResponse.model_validate(quote)


@app.post("/v1/quotes/batch")
def create_quote_batch(request: QuoteBatchRequest) -> QuoteBatchResponse:
    """Calcula el precio de varios turnos de una cancha, en el mismo orden."""
    quotes = [
        QuoteResponse.model_validate(
            calculate_quote(request.base_price, starts_at, request.booked_at)
        )
        for starts_at in request.starts_at
    ]
    return QuoteBatchResponse(quotes=quotes)
