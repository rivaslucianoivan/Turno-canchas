"""Pruebas de las reglas de precio, sin pasar por HTTP."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest

from app.pricing import VENUE_TIMEZONE, AdjustmentCode, Quote, calculate_quote

BASE_PRICE = Decimal("40000")


def local(day: int, hour: int, minute: int = 0) -> datetime:
    """Fecha de enero de 2030 en hora de la cancha. El 10 es jueves y el 12, sábado."""
    return datetime(2030, 1, day, hour, minute, tzinfo=VENUE_TIMEZONE)


def quote(starts_at: datetime, *, notice: timedelta = timedelta(days=1)) -> Quote:
    return calculate_quote(BASE_PRICE, starts_at, starts_at - notice)


def codes(result: Quote) -> list[AdjustmentCode]:
    return [adjustment.code for adjustment in result.adjustments]


def test_regular_slot_costs_the_base_price():
    result = quote(local(10, 15))

    assert result.adjustments == []
    assert result.total_price == BASE_PRICE


@pytest.mark.parametrize(
    ("hour", "minute", "is_peak"),
    [(17, 59, False), (18, 0, True), (22, 59, True), (23, 0, False)],
)
def test_peak_hours_limits(hour: int, minute: int, is_peak: bool):
    result = quote(local(10, hour, minute))

    assert (AdjustmentCode.PEAK_HOURS in codes(result)) is is_peak


@pytest.mark.parametrize(
    ("day", "is_weekend"),
    [(11, False), (12, True), (13, True), (14, False)],
    ids=["viernes", "sabado", "domingo", "lunes"],
)
def test_weekend_days(day: int, is_weekend: bool):
    result = quote(local(day, 15))

    assert (AdjustmentCode.WEEKEND in codes(result)) is is_weekend


@pytest.mark.parametrize(
    ("notice", "is_early"),
    [
        (timedelta(days=7), True),
        (timedelta(days=7) - timedelta(seconds=1), False),
    ],
    ids=["siete_dias_justos", "un_segundo_menos"],
)
def test_early_booking_limit(notice: timedelta, is_early: bool):
    result = quote(local(10, 15), notice=notice)

    assert (AdjustmentCode.EARLY_BOOKING in codes(result)) is is_early


def test_each_rule_changes_the_price_by_its_percent():
    assert quote(local(10, 20)).total_price == Decimal("50000")
    assert quote(local(12, 15)).total_price == Decimal("46000")
    assert quote(local(10, 15), notice=timedelta(days=10)).total_price == Decimal("36000")


def test_percentages_add_up_over_the_base_price():
    # Sábado a las 20: 25 % + 15 % = 40 %. Si se encadenaran, daría 57500.
    assert quote(local(12, 20)).total_price == Decimal("56000")
    # Con anticipación: 25 % + 15 % - 10 % = 30 %
    assert quote(local(12, 20), notice=timedelta(days=10)).total_price == Decimal("52000")


def test_rules_use_the_local_time_of_the_court():
    # En UTC ya es sábado a las 01:00, pero en la cancha todavía es viernes a las 22:00.
    result = quote(datetime(2030, 1, 12, 1, 0, tzinfo=UTC))

    assert codes(result) == [AdjustmentCode.PEAK_HOURS]


def test_breakdown_always_adds_up_to_the_total():
    starts_at = local(12, 20)
    result = calculate_quote(Decimal("0.10"), starts_at, starts_at - timedelta(days=10))

    amounts = [adjustment.amount for adjustment in result.adjustments]
    assert amounts == [Decimal("0.03"), Decimal("0.02"), Decimal("-0.01")]
    assert result.total_price == Decimal("0.10") + sum(amounts)
