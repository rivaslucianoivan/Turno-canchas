"""Formato de los datos que entran y salen de la API. Pydantic los valida."""

from decimal import Decimal
from typing import Annotated, Self

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, model_validator

from app.pricing import AdjustmentCode

Price = Annotated[Decimal, Field(ge=0, max_digits=10, decimal_places=2)]


class QuoteRequest(BaseModel):
    # Un campo desconocido es un error: ayuda a detectar nombres mal escritos.
    model_config = ConfigDict(
        extra="forbid",
        json_schema_extra={
            "example": {
                "base_price": "40000.00",
                "starts_at": "2030-01-12T20:00:00-03:00",
                "booked_at": "2030-01-10T15:00:00-03:00",
            }
        },
    )

    base_price: Price
    # AwareDatetime rechaza fechas sin zona horaria, que serían ambiguas.
    starts_at: AwareDatetime
    booked_at: AwareDatetime

    @model_validator(mode="after")
    def check_booked_before_start(self) -> Self:
        if self.booked_at > self.starts_at:
            raise ValueError("booked_at no puede ser posterior a starts_at")
        return self


class QuoteBatchRequest(BaseModel):
    """Varios turnos de una misma cancha, para cotizarlos en un solo pedido."""

    model_config = ConfigDict(extra="forbid")

    base_price: Price
    starts_at: Annotated[list[AwareDatetime], Field(min_length=1, max_length=100)]
    booked_at: AwareDatetime

    @model_validator(mode="after")
    def check_booked_before_start(self) -> Self:
        if any(self.booked_at > starts_at for starts_at in self.starts_at):
            raise ValueError("booked_at no puede ser posterior a ningún starts_at")
        return self


class AdjustmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    code: AdjustmentCode
    percent: int
    amount: Decimal


class QuoteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    base_price: Decimal
    adjustments: list[AdjustmentResponse]
    total_price: Decimal


class QuoteBatchResponse(BaseModel):
    # En el mismo orden que los turnos recibidos.
    quotes: list[QuoteResponse]
