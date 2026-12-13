"""Responsible AI Outlier Shield & anonymous session rate limiting."""

from __future__ import annotations

import sqlite3
from typing import Any

from services.fare_engine import get_baseline_fare, round_to_50


def validate_report_submission(
    conn: sqlite3.Connection,
    corridor: dict[str, Any],
    ride_type: str,
    amount_paid_fcfa: int | float | None,
    session_token: str | None,
) -> dict[str, Any]:
    """Enforces 0.5x–3.0x baseline bounds and anonymous session rate limiting."""
    try:
        amount = float(amount_paid_fcfa) if amount_paid_fcfa is not None else -1
    except (TypeError, ValueError):
        amount = -1

    if amount <= 0:
        return {
            "ok": False,
            "status": 400,
            "reason": "invalid_amount",
            "message": "Please enter a valid fare amount in FCFA.",
        }

    # Anonymous anti-spam rate limiting using localStorage UUID token
    if session_token and session_token != "anonymous":
        recent_count = conn.execute(
            """
            SELECT COUNT(*) FROM fare_reports
            WHERE session_token = ?
              AND created_at >= datetime('now', '-10 minutes')
            """,
            (session_token,),
        ).fetchone()[0]
        if recent_count >= 6:
            return {
                "ok": False,
                "status": 429,
                "reason": "rate_limited",
                "message": "Anti-spam shield: Please wait a few minutes before submitting another fare report.",
            }

    baseline = get_baseline_fare(corridor, ride_type)
    min_allowed = round_to_50(baseline * 0.5)
    max_allowed = round_to_50(baseline * 3.0)

    if amount < min_allowed or amount > max_allowed:
        return {
            "ok": False,
            "status": 422,
            "reason": "outlier_rejected",
            "bounds": {
                "minAllowed": min_allowed,
                "maxAllowed": max_allowed,
                "baseline": baseline,
            },
            "message": (
                f"Responsible AI Outlier Shield rejected {int(amount)} FCFA: submissions for this route "
                f"must fall between {min_allowed} and {max_allowed} FCFA (0.5x–3.0x baseline of "
                f"{baseline} FCFA) to prevent spam manipulation."
            ),
        }

    return {
        "ok": True,
        "bounds": {
            "minAllowed": min_allowed,
            "maxAllowed": max_allowed,
            "baseline": baseline,
        },
    }


def validate_pulse_vote(
    conn: sqlite3.Connection, city: str, pulse_type: str, session_token: str | None
) -> dict[str, Any]:
    """Rate-limits anonymous community pulse votes (Fuel Queue / Event Traffic)."""
    token = session_token or "anonymous"
    recent_votes = conn.execute(
        """
        SELECT COUNT(*) FROM community_pulses
        WHERE session_token = ?
          AND city = ?
          AND pulse_type = ?
          AND created_at >= datetime('now', '-10 minutes')
        """,
        (token, city, pulse_type),
    ).fetchone()[0]

    if recent_votes >= 2:
        return {
            "ok": False,
            "status": 429,
            "message": f"Your session already flagged {pulse_type.replace('_', ' ')} in {city} recently.",
        }

    return {"ok": True}
