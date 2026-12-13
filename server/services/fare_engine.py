"""Dynamic 5-Factor Fare Bracket Engine (FCFA) and Driver Quote Evaluator."""

from __future__ import annotations

import sqlite3
from datetime import date
from typing import Any


def round_to_50(amount: float) -> int:
    """Rounds an FCFA amount to the nearest 50 FCFA (minimum 100 FCFA)."""
    return max(100, int(round(amount / 50.0) * 50))


def get_baseline_fare(corridor: dict[str, Any] | None, ride_type: str = "shared_taxi") -> int:
    """Returns the baseline FCFA fare for a corridor and ride type."""
    if not corridor:
        return 350
    if ride_type == "private_drop":
        return int(corridor["base_drop_fcfa"])
    if ride_type == "moto_bike":
        return int(corridor["base_bike_fcfa"])
    return int(corridor["base_shared_fcfa"])


def get_active_events_for_corridor(
    conn: sqlite3.Connection, city: str, corridor_tag: str
) -> list[dict[str, Any]]:
    """Fetches active campus or seasonal events matching a city and corridor tag."""
    today = date.today().isoformat()
    rows = conn.execute(
        """
        SELECT * FROM campus_events
        WHERE city = ?
          AND (corridor_tag = ? OR corridor_tag = 'ALL')
          AND (is_active = 1 OR (? BETWEEN start_date AND end_date))
        ORDER BY surge_multiplier DESC
        """,
        (city, corridor_tag, today),
    ).fetchall()
    return [dict(r) for r in rows]


def calculate_fare_brackets(
    corridor: dict[str, Any],
    fuel_status: dict[str, Any] | None,
    active_events: list[dict[str, Any]] | None = None,
    ride_type: str = "shared_taxi",
    time_of_day: str = "day",
    weather: str = "clear",
    luggage: str = "none",
) -> dict[str, Any]:
    """Calculates Low, Standard Fair, and Peak Surge Ceiling FCFA brackets plus factor breakdown."""
    events = active_events or []
    base = get_baseline_fare(corridor, ride_type)

    # Factor 2: Daily Fuel & Scarcity Pulse (CSPH ~840 Super / ~828 Gasoil)
    super_baseline = 840
    super_price = int(fuel_status["super_fcfa"]) if fuel_status else super_baseline
    pump_ratio = max(1.0, super_price / super_baseline)

    supply_status = fuel_status["supply_status"] if fuel_status else "Normal"
    supply_multiplier = 1.0
    if supply_status == "Long Station Queues":
        supply_multiplier = 1.15
    elif supply_status == "Scarcity":
        supply_multiplier = 1.35

    road_condition = fuel_status["road_condition"] if fuel_status else "Normal"
    road_multiplier = 1.0
    if road_condition == "Heavy Gridlock":
        road_multiplier = 1.12
    elif road_condition == "Ghost Town / Low Vehicles":
        road_multiplier = 1.40

    # Factor 3: Academic & Seasonal Event Surge Detector
    top_event = events[0] if events else None
    event_multiplier = float(top_event["surge_multiplier"]) if top_event else 1.0

    # Factor 5: Time, Rain & Luggage Modifiers
    time_multiplier = {"day": 1.0, "rush_hour": 1.15, "night": 1.25}.get(time_of_day, 1.0)
    weather_multiplier = 1.2 if weather == "rain" else 1.0

    if luggage == "medium":
        luggage_addon = 0 if ride_type == "private_drop" else 100
    elif luggage == "heavy":
        luggage_addon = 300 if ride_type == "private_drop" else (250 if ride_type == "moto_bike" else 350)
    else:
        luggage_addon = 0

    context_multiplier = min(
        2.4,
        pump_ratio
        * supply_multiplier
        * road_multiplier
        * event_multiplier
        * time_multiplier
        * weather_multiplier,
    )

    low_raw = base * max(0.95, min(1.15, 1.1 if event_multiplier > 1 else 1.0)) + luggage_addon * 0.5
    standard_raw = base * context_multiplier + luggage_addon
    peak_raw = standard_raw * 1.18 + (100 if luggage == "heavy" else 50)

    low_fcfa = round_to_50(low_raw)
    standard_fcfa = max(low_fcfa, round_to_50(standard_raw))
    standard_low_fcfa = max(low_fcfa, round_to_50(standard_fcfa * 0.92))
    standard_high_fcfa = max(standard_fcfa, round_to_50(standard_fcfa * 1.08))
    peak_fcfa = max(standard_high_fcfa + 50, round_to_50(peak_raw))

    # Factor 4: Demi-Terrain (Split-Route) Warning
    split_route_comparison = None
    if corridor.get("split_route_note"):
        leg_one = round_to_50(base * 0.65 * max(1.0, event_multiplier * 0.9))
        leg_two = round_to_50(base * 0.65 * max(1.0, event_multiplier * 0.9))
        split_estimated = leg_one + leg_two + luggage_addon
        split_route_comparison = {
            "hasWarning": True,
            "note": corridor["split_route_note"],
            "directSharedFcfa": standard_fcfa,
            "splitEstimatedFcfa": max(standard_fcfa + 100, split_estimated),
            "directDropFcfa": round_to_50(
                corridor["base_drop_fcfa"] * max(1.0, event_multiplier * 0.92) + luggage_addon
            ),
        }

    factors = [
        {
            "key": "baseline",
            "label": "Corridor Baseline",
            "detail": f"{corridor['origin']} ↔ {corridor['destination']} ({ride_type.replace('_', ' ')})",
            "impact": f"{base} FCFA",
        },
        {
            "key": "fuel_road",
            "label": "Fuel & Street Pulse",
            "detail": f"Super {super_price} FCFA · {supply_status} · {road_condition}",
            "impact": f"{round((pump_ratio * supply_multiplier * road_multiplier - 1) * 100)}%",
        },
        {
            "key": "event",
            "label": "Academic / Holiday Surge",
            "detail": top_event["event_name"] if top_event else "No active campus/holiday surge",
            "impact": f"x{event_multiplier:.2f}" if top_event else "Normal",
        },
        {
            "key": "conditions",
            "label": "Time, Rain & Luggage",
            "detail": f"{time_of_day.replace('_', ' ')} · {weather} · {luggage} luggage",
            "impact": f"+{round((time_multiplier * weather_multiplier - 1) * 100)}% + {luggage_addon} FCFA",
        },
    ]

    return {
        "low_fcfa": low_fcfa,
        "standard_low_fcfa": standard_low_fcfa,
        "standard_fcfa": standard_fcfa,
        "standard_high_fcfa": standard_high_fcfa,
        "peak_fcfa": peak_fcfa,
        "factors": factors,
        "splitRouteComparison": split_route_comparison,
    }


def evaluate_driver_quote(
    quoted_price_fcfa: int | float | str | None, brackets: dict[str, Any]
) -> dict[str, Any] | None:
    """Evaluates a driver's quoted fare against calculated brackets."""
    if quoted_price_fcfa is None or quoted_price_fcfa == "":
        return None

    try:
        quoted = int(float(quoted_price_fcfa))
    except (TypeError, ValueError):
        return None

    if quoted <= 0:
        return None

    if quoted <= brackets["standard_high_fcfa"]:
        return {
            "status": "fair",
            "verdict": "Fair Price",
            "label": "Great Off-Peak Deal" if quoted <= brackets["low_fcfa"] else "Fair Price",
            "quotedFcfa": quoted,
            "counterOfferFcfa": quoted,
            "diffFcfa": 0,
            "summary": (
                f"{quoted} FCFA fits cleanly within today's fair bracket "
                f"({brackets['standard_low_fcfa']}–{brackets['standard_high_fcfa']} FCFA)."
            ),
        }

    if quoted <= brackets["peak_fcfa"]:
        counter = brackets["standard_fcfa"]
        return {
            "status": "negotiable",
            "verdict": "Slightly High",
            "label": "Slightly High — Bargain Down",
            "quotedFcfa": quoted,
            "counterOfferFcfa": counter,
            "diffFcfa": quoted - counter,
            "summary": (
                f"{quoted} FCFA is near the peak surge ceiling. "
                f"Politely bargain down toward {counter} FCFA."
            ),
        }

    counter = brackets["standard_high_fcfa"]
    return {
        "status": "overcharge",
        "verdict": "Overcharge Alert",
        "label": f"Overcharge Alert — Counter with {counter} FCFA",
        "quotedFcfa": quoted,
        "counterOfferFcfa": counter,
        "diffFcfa": quoted - counter,
        "summary": (
            f"{quoted} FCFA exceeds the surge ceiling ({brackets['peak_fcfa']} FCFA). "
            f"Counter with {counter} FCFA or step to the next taxi."
        ),
    }
