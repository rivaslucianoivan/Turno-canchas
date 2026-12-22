"""Reglas de precio. No conoce HTTP ni FastAPI: recibe datos y devuelve un resultado."""

from dataclasses import dataclass
from datetime import datetime, time, timedelta
from decimal import ROUND_HALF_UP, Decimal
from enum import StrEnum
from zoneinfo import ZoneInfo

VENUE_TIMEZONE = ZoneInfo("America/Argentina/Buenos_Aires")

PEAK_START = time(18, 0)
PEAK_END = time(23, 0)
PEAK_PERCENT = 25

SATURDAY = 5  # datetime.weekday(): lunes es 0 y domingo es 6
WEEKEND_PERCENT = 15

EARLY_BOOKING_NOTICE = timedelta(days=7)
EARLY_BOOKING_PERCENT = -10

CENT = Decimal("0.01")


class AdjustmentCode(StrEnum):
    PEAK_HOURS = "peak_hours"
    WEEKEND = "weekend"
    EARLY_BOOKING = "early_booking"


@dataclass(frozen=True)
class Adjustment:
    code: AdjustmentCode
    percent: int
    amount: Decimal


@dataclass(frozen=True)
class Quote:
    base_price: Decimal
    adjustments: list[Adjustment]
    total_price: Decimal


def calculate_quote(base_price: Decimal, starts_at: datetime, booked_at: datetime) -> Quote:
    """Calcula el precio de un turno. Las dos fechas deben incluir zona horaria."""
    base_price = base_price.quantize(CENT)
    # Las reglas hablan de la hora en la cancha, no de la hora en que llegó el dato.
    local_start = starts_at.astimezone(VENUE_TIMEZONE)

    percents: list[tuple[AdjustmentCode, int]] = []
    if PEAK_START <= local_start.time() < PEAK_END:
        percents.append((AdjustmentCode.PEAK_HOURS, PEAK_PERCENT))
    if local_start.weekday() >= SATURDAY:
        percents.append((AdjustmentCode.WEEKEND, WEEKEND_PERCENT))
    if starts_at - booked_at >= EARLY_BOOKING_NOTICE:
        percents.append((AdjustmentCode.EARLY_BOOKING, EARLY_BOOKING_PERCENT))

    # Cada porcentaje se aplica sobre el precio base, no sobre el precio ya ajustado.
    adjustments = [
        Adjustment(code, percent, _percent_of(base_price, percent)) for code, percent in percents
    ]
    # El total sale de los montos ya redondeados: así el detalle siempre suma exacto.
    total_price = base_price + sum(item.amount for item in adjustments)
    return Quote(base_price, adjustments, total_price)


def _percent_of(amount: Decimal, percent: int) -> Decimal:
    return (amount * percent / 100).quantize(CENT, rounding=ROUND_HALF_UP)
