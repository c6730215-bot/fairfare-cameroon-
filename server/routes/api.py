"""FastAPI REST endpoints for FairFare Cameroon."""

from __future__ import annotations

import sqlite3
from datetime import date, datetime, timezone
from typing import Any

from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from db.database import get_connection
from services.fare_engine import (
    calculate_fare_brackets,
    evaluate_driver_quote,
    get_active_events_for_corridor,
)
from services.gemini_service import (
    generate_negotiation_lines,
    is_gemini_configured,
    parse_commuter_query,
)
from services.outlier_shield import validate_pulse_vote, validate_report_submission

router = APIRouter(prefix="/api")


class ParseQueryRequest(BaseModel):
    query: str = ""
    preferredCity: str = ""


class EstimateRequest(BaseModel):
    corridorId: int
    rideType: str = "shared_taxi"
    timeOfDay: str = "day"
    weather: str = "clear"
    luggage: str = "none"
    quotedPriceFcfa: int | float | str | None = None


class ReportRequest(BaseModel):
    corridorId: int
    rideType: str = "shared_taxi"
    amountPaidFcfa: int | float | None = None
    hadLuggage: bool = False
    eventFlagged: bool = False
    sessionToken: str = "anonymous"


class PulseRequest(BaseModel):
    city: str = ""
    pulseType: str = ""
    sessionToken: str = "anonymous"


def _build_bootstrap_payload(conn: sqlite3.Connection) -> dict[str, Any]:
    fuel_statuses = [
        dict(r)
        for r in conn.execute("SELECT * FROM city_fuel_status ORDER BY id ASC").fetchall()
    ]
    corridors = [
        dict(r)
        for r in conn.execute(
            "SELECT * FROM student_corridors ORDER BY city ASC, id ASC"
        ).fetchall()
    ]

    today = date.today().isoformat()
    active_events = [
        dict(r)
        for r in conn.execute(
            """
            SELECT * FROM campus_events
            WHERE is_active = 1 OR (? BETWEEN start_date AND end_date)
            ORDER BY surge_multiplier DESC
            """,
            (today,),
        ).fetchall()
    ]

    recent_reports = [
        dict(r)
        for r in conn.execute(
            """
            SELECT
                fr.id,
                fr.city,
                fr.corridor_id,
                sc.origin,
                sc.destination,
                sc.base_shared_fcfa,
                fr.ride_type,
                fr.amount_paid_fcfa,
                fr.had_luggage,
                fr.event_flagged,
                fr.verdict,
                fr.created_at
            FROM fare_reports fr
            JOIN student_corridors sc ON sc.id = fr.corridor_id
            ORDER BY fr.created_at DESC, fr.id DESC
            LIMIT 25
            """
        ).fetchall()
    ]

    pulse_rows = [
        dict(r)
        for r in conn.execute(
            """
            SELECT city, pulse_type, COUNT(*) AS count
            FROM community_pulses
            WHERE created_at >= datetime('now', '-24 hours')
            GROUP BY city, pulse_type
            """
        ).fetchall()
    ]

    city_stats = []
    for fs in fuel_statuses:
        city_name = fs["city"]
        city_reports = conn.execute(
            """
            SELECT fr.amount_paid_fcfa, fr.verdict, sc.base_shared_fcfa
            FROM fare_reports fr
            JOIN student_corridors sc ON sc.id = fr.corridor_id
            WHERE fr.city = ?
            """,
            (city_name,),
        ).fetchall()

        count = len(city_reports)
        avg_paid = (
            round(sum(r["amount_paid_fcfa"] for r in city_reports) / count) if count else 0
        )
        avg_base = (
            round(sum(r["base_shared_fcfa"] for r in city_reports) / count) if count else 0
        )
        overcharge_count = sum(
            1 for r in city_reports if r["verdict"] == "Overcharge Alert"
        )

        fuel_votes = next(
            (p["count"] for p in pulse_rows if p["city"] == city_name and p["pulse_type"] == "fuel_queue"),
            0,
        )
        event_votes = next(
            (p["count"] for p in pulse_rows if p["city"] == city_name and p["pulse_type"] == "event_traffic"),
            0,
        )

        city_stats.append(
            {
                "city": city_name,
                "reportCount": count,
                "avgPaidFcfa": avg_paid,
                "avgBaselineFcfa": avg_base,
                "overchargeCount": overcharge_count,
                "fuelVotes": fuel_votes,
                "eventVotes": event_votes,
                "supplyStatus": fs["supply_status"],
                "roadCondition": fs["road_condition"],
            }
        )

    return {
        "cities": [f["city"] for f in fuel_statuses],
        "fuelStatuses": fuel_statuses,
        "corridors": corridors,
        "activeEvents": active_events,
        "recentReports": recent_reports,
        "cityStats": city_stats,
        "aiAvailable": is_gemini_configured(),
        "generatedAt": datetime.now(timezone.utc).isoformat(),
    }


def _compute_estimate_payload(
    conn: sqlite3.Connection,
    corridor_id: int,
    ride_type: str = "shared_taxi",
    time_of_day: str = "day",
    weather: str = "clear",
    luggage: str = "none",
    quoted_price_fcfa: int | float | str | None = None,
) -> dict[str, Any] | None:
    row = conn.execute(
        "SELECT * FROM student_corridors WHERE id = ?", (int(corridor_id),)
    ).fetchone()
    if not row:
        return None

    corridor = dict(row)
    fuel_row = conn.execute(
        "SELECT * FROM city_fuel_status WHERE city = ?", (corridor["city"],)
    ).fetchone()
    fuel_status = dict(fuel_row) if fuel_row else None

    active_events = get_active_events_for_corridor(
        conn, corridor["city"], corridor["corridor_tag"]
    )
    brackets = calculate_fare_brackets(
        corridor=corridor,
        fuel_status=fuel_status,
        active_events=active_events,
        ride_type=ride_type,
        time_of_day=time_of_day,
        weather=weather,
        luggage=luggage,
    )
    quote_evaluation = evaluate_driver_quote(quoted_price_fcfa, brackets)
    negotiation_lines, ai_mode = generate_negotiation_lines(
        corridor=corridor,
        ride_type=ride_type,
        brackets=brackets,
        quote_evaluation=quote_evaluation,
        active_events=active_events,
        weather=weather,
        luggage=luggage,
        time_of_day=time_of_day,
    )

    return {
        "corridor": corridor,
        "rideType": ride_type,
        "timeOfDay": time_of_day,
        "weather": weather,
        "luggage": luggage,
        "fuelStatus": fuel_status,
        "activeEvents": active_events,
        "brackets": brackets,
        "quoteEvaluation": quote_evaluation,
        "negotiationLines": negotiation_lines,
        "aiMode": ai_mode,
    }


@router.get("/health")
def health() -> dict[str, Any]:
    return {
        "ok": True,
        "service": "FairFare Cameroon API (FastAPI)",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/bootstrap")
def bootstrap() -> dict[str, Any]:
    conn = get_connection()
    try:
        return _build_bootstrap_payload(conn)
    finally:
        conn.close()


@router.post("/parse-query")
def parse_query(body: ParseQueryRequest):
    if not body.query or not body.query.strip():
        return JSONResponse(
            status_code=400,
            content={"error": "Please enter a route or fare question."},
        )

    conn = get_connection()
    try:
        corridors = [
            dict(r)
            for r in conn.execute("SELECT * FROM student_corridors ORDER BY id ASC").fetchall()
        ]
        parsed, parse_ai_mode = parse_commuter_query(
            query=body.query.strip(),
            corridors=corridors,
            preferred_city=body.preferredCity,
        )
        estimate = _compute_estimate_payload(
            conn=conn,
            corridor_id=parsed["corridorId"],
            ride_type=parsed["rideType"],
            time_of_day=parsed["timeOfDay"],
            weather=parsed["weather"],
            luggage=parsed["luggage"],
            quoted_price_fcfa=parsed.get("quotedPriceFcfa"),
        )
        combined_mode = (
            "gemini_live"
            if parse_ai_mode == "gemini_live"
            or (estimate and estimate.get("aiMode") == "gemini_live")
            else "offline_fallback"
        )
        return {
            "parsedParams": parsed,
            "estimate": estimate,
            "aiMode": combined_mode,
        }
    finally:
        conn.close()


@router.post("/estimate")
def estimate(body: EstimateRequest):
    conn = get_connection()
    try:
        payload = _compute_estimate_payload(
            conn=conn,
            corridor_id=body.corridorId,
            ride_type=body.rideType,
            time_of_day=body.timeOfDay,
            weather=body.weather,
            luggage=body.luggage,
            quoted_price_fcfa=body.quotedPriceFcfa,
        )
        if not payload:
            return JSONResponse(
                status_code=404,
                content={"error": "Selected student corridor was not found."},
            )
        return payload
    finally:
        conn.close()


@router.post("/reports", status_code=201)
def create_report(body: ReportRequest):
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM student_corridors WHERE id = ?", (int(body.corridorId),)
        ).fetchone()
        if not row:
            return JSONResponse(status_code=404, content={"error": "Corridor not found."})

        corridor = dict(row)
        validation = validate_report_submission(
            conn=conn,
            corridor=corridor,
            ride_type=body.rideType,
            amount_paid_fcfa=body.amountPaidFcfa,
            session_token=body.sessionToken,
        )
        if not validation["ok"]:
            return JSONResponse(
                status_code=validation["status"],
                content={
                    "error": validation["message"],
                    "reason": validation.get("reason"),
                    "bounds": validation.get("bounds"),
                },
            )

        fuel_row = conn.execute(
            "SELECT * FROM city_fuel_status WHERE city = ?", (corridor["city"],)
        ).fetchone()
        fuel_status = dict(fuel_row) if fuel_row else None
        active_events = get_active_events_for_corridor(
            conn, corridor["city"], corridor["corridor_tag"]
        )
        brackets = calculate_fare_brackets(
            corridor=corridor,
            fuel_status=fuel_status,
            active_events=active_events,
            ride_type=body.rideType,
            time_of_day="day",
            weather="clear",
            luggage="heavy" if body.hadLuggage else "none",
        )
        evaluation = evaluate_driver_quote(body.amountPaidFcfa, brackets)
        verdict = evaluation["verdict"] if evaluation else "Fair Price"

        cursor = conn.execute(
            """
            INSERT INTO fare_reports (
                city, corridor_id, ride_type, amount_paid_fcfa,
                had_luggage, event_flagged, verdict, session_token, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
            """,
            (
                corridor["city"],
                corridor["id"],
                body.rideType,
                round(float(body.amountPaidFcfa)),
                1 if body.hadLuggage else 0,
                1 if body.eventFlagged else 0,
                verdict,
                body.sessionToken,
            ),
        )
        conn.commit()

        saved_row = conn.execute(
            """
            SELECT
                fr.*,
                sc.origin,
                sc.destination,
                sc.base_shared_fcfa
            FROM fare_reports fr
            JOIN student_corridors sc ON sc.id = fr.corridor_id
            WHERE fr.id = ?
            """,
            (cursor.lastrowid,),
        ).fetchone()

        bootstrap_data = _build_bootstrap_payload(conn)
        return {
            "report": dict(saved_row),
            "verdict": verdict,
            "evaluation": evaluation,
            "bounds": validation["bounds"],
            "recentReports": bootstrap_data["recentReports"],
            "cityStats": bootstrap_data["cityStats"],
        }
    finally:
        conn.close()


@router.post("/pulse", status_code=201)
def create_pulse(body: PulseRequest):
    if not body.city or body.pulseType not in ("fuel_queue", "event_traffic"):
        return JSONResponse(
            status_code=400,
            content={"error": "Valid city and pulseType are required."},
        )

    conn = get_connection()
    try:
        city_row = conn.execute(
            "SELECT * FROM city_fuel_status WHERE city = ?", (body.city,)
        ).fetchone()
        if not city_row:
            return JSONResponse(status_code=404, content={"error": "City not found."})

        check = validate_pulse_vote(conn, body.city, body.pulseType, body.sessionToken)
        if not check["ok"]:
            return JSONResponse(
                status_code=check["status"],
                content={"error": check["message"]},
            )

        conn.execute(
            """
            INSERT INTO community_pulses (city, pulse_type, session_token, created_at)
            VALUES (?, ?, ?, datetime('now'))
            """,
            (body.city, body.pulseType, body.sessionToken),
        )

        if body.pulseType == "fuel_queue":
            queue_votes = conn.execute(
                """
                SELECT COUNT(*) FROM community_pulses
                WHERE city = ? AND pulse_type = 'fuel_queue'
                  AND created_at >= datetime('now', '-24 hours')
                """,
                (body.city,),
            ).fetchone()[0]
            next_supply = "Scarcity" if queue_votes >= 3 else "Long Station Queues"
            conn.execute(
                "UPDATE city_fuel_status SET supply_status = ?, updated_at = datetime('now') WHERE city = ?",
                (next_supply, body.city),
            )

        if body.pulseType == "event_traffic":
            conn.execute(
                "UPDATE city_fuel_status SET road_condition = 'Heavy Gridlock', updated_at = datetime('now') WHERE city = ?",
                (body.city,),
            )
            event_row = conn.execute(
                "SELECT id FROM campus_events WHERE city = ? LIMIT 1", (body.city,)
            ).fetchone()
            if event_row:
                conn.execute(
                    "UPDATE campus_events SET is_active = 1 WHERE id = ?", (event_row["id"],)
                )

        conn.commit()
        bootstrap_data = _build_bootstrap_payload(conn)
        return {
            "message": (
                f"Fuel queue pulse recorded for {body.city}."
                if body.pulseType == "fuel_queue"
                else f"Event & traffic surge flagged for {body.city}."
            ),
            "fuelStatuses": bootstrap_data["fuelStatuses"],
            "activeEvents": bootstrap_data["activeEvents"],
            "cityStats": bootstrap_data["cityStats"],
        }
    finally:
        conn.close()
