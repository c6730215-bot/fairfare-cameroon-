"""Google Gemini structured JSON parser & trilingual tips with deterministic Pidgin/English fallback."""

from __future__ import annotations

import json
import os
import re
from typing import Any

try:
    from google import genai
    from google.genai import types
except ImportError:  # pragma: no cover - fallback active if SDK missing
    genai = None
    types = None


def is_gemini_configured() -> bool:
    """Returns True if GEMINI_API_KEY is set to a real non-placeholder value."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    return bool(api_key and api_key != "your_gemini_api_key_here")


def _get_gemini_client() -> Any | None:
    if genai is None or not is_gemini_configured():
        return None
    return genai.Client(api_key=os.getenv("GEMINI_API_KEY", "").strip())


def parse_query_deterministic(
    query: str, corridors: list[dict[str, Any]], preferred_city: str = ""
) -> dict[str, Any]:
    """Deterministic Pidgin & English keyword parser for offline resilience."""
    text = (query or "").lower()

    # 1. Time of day
    time_of_day = "day"
    if re.search(r"\b(night|8\s*pm|9\s*pm|10\s*pm|11\s*pm|20h|21h|22h|late|dark|evening|midnight)\b", text):
        time_of_day = "night"
    elif re.search(
        r"\b(rush|morning|5\s*pm|6\s*pm|7\s*am|8\s*am|traffic|jam|holdup|graduation|convocation|matriculation|resumption)\b",
        text,
    ):
        time_of_day = "rush_hour"

    # 2. Weather
    weather = "rain" if re.search(r"\b(rain|rainy|wet|storm|flood|rain dey fall)\b", text) else "clear"

    # 3. Luggage
    luggage = "none"
    if re.search(r"\b(two|2|big|heavy|box|boxes|suitcase|suitcases|ghana must go|trunk|load|bags)\b", text):
        luggage = "heavy"
    elif re.search(r"\b(bag|backpack|medium|small load|parcel)\b", text):
        luggage = "medium"

    # 4. Ride type
    ride_type = "shared_taxi"
    if re.search(r"\b(drop|charter|private|course|depot|alone)\b", text):
        ride_type = "private_drop"
    elif re.search(r"\b(bike|okada|moto|benskin)\b", text):
        ride_type = "moto_bike"

    # 5. Quoted price
    quoted_price_fcfa: int | None = None
    explicit_match = re.search(
        r"(?:say|ask|asks|asked|charge|charges|quote|quoted|want|wants|for|pay)\s*(\d{3,5})",
        text,
    ) or re.search(r"(\d{3,5})\s*(?:fcfa|cfa|frs|francs)", text)

    if explicit_match:
        quoted_price_fcfa = int(explicit_match.group(1))
    else:
        nums = [
            int(m.group(1))
            for m in re.finditer(r"\b(\d{3,5})\b", text)
            if 150 <= int(m.group(1)) <= 20000 and int(m.group(1)) not in (2025, 2026)
        ]
        if nums:
            quoted_price_fcfa = nums[-1]

    # 6. Landmark scoring
    landmark_aliases = [
        (r"(mile\s*4|nkwen)", "origin", "Mile 4"),
        (r"(bambili|uba)", "dest", "Bambili"),
        (r"(commercial\s*ave|city\s*chemist)", "origin", "Commercial Ave"),
        (r"(mile\s*2|foncha)", "origin", "Mile 2"),
        (r"(up\s*station)", "origin", "Up Station"),
        (r"(mile\s*17)", "origin", "Mile 17"),
        (r"(molyko|ub\s*junction|\bub\b)", "any", "Molyko"),
        (r"(bonduma|mayor)", "origin", "Bonduma"),
        (r"(muea)", "dest", "Muea"),
        (r"(checkpoint|soppo|buea town)", "dest", "Checkpoint"),
        (r"(melen|obili)", "origin", "Melen"),
        (r"(ngoa|uy1)", "dest", "Ngoa-Ekellé"),
        (r"(poste\s*centrale|mokolo)", "origin", "Poste Centrale"),
        (r"(omnisports|ngousso|soa|uy2)", "any", "Soa"),
        (r"(biyem)", "origin", "Biyem-Assi"),
        (r"(ndokotti)", "origin", "Ndokotti"),
        (r"(ange\s*rapha|akwa|campus\s*1)", "dest", "Ange Raphaël"),
        (r"(logbessou|pk8|pk14|campus\s*2)", "dest", "Logbessou"),
        (r"(bonamoussadi|makepe)", "origin", "Bonamoussadi"),
        (r"(bonab|deido)", "origin", "Bonabéri"),
    ]

    best_corridor: dict[str, Any] | None = None
    best_score = -1

    for c in corridors:
        score = 0
        if preferred_city and c["city"].lower() == preferred_city.lower():
            score += 1
        if c["city"].lower() in text:
            score += 4

        hay = f"{c['origin']} {c['destination']}".lower()
        for token in re.split(r"[^a-z0-9]+", hay):
            if len(token) >= 3 and token in text:
                score += 3

        for pattern, target, needle in landmark_aliases:
            if re.search(pattern, text):
                if target == "origin" and needle in c["origin"]:
                    score += 6
                elif target == "dest" and needle in c["destination"]:
                    score += 6
                elif target == "any" and needle.lower() in hay:
                    score += 5

        if score > best_score:
            best_score = score
            best_corridor = c

    if not best_corridor:
        best_corridor = next(
            (c for c in corridors if c["city"].lower() == (preferred_city or "").lower()),
            corridors[0],
        )

    split_route_mentioned = bool(
        re.search(r"\b(pk8|stop at|halfway|demi|split|two taxis|drop at)\b", text)
    )

    return {
        "city": best_corridor["city"],
        "corridorId": best_corridor["id"],
        "rideType": ride_type,
        "timeOfDay": time_of_day,
        "weather": weather,
        "luggage": luggage,
        "quotedPriceFcfa": quoted_price_fcfa,
        "splitRouteMentioned": split_route_mentioned,
        "explanation": (
            f"Matched {best_corridor['origin']} ↔ {best_corridor['destination']} "
            f"({best_corridor['city']}) with {time_of_day.replace('_', ' ')}, "
            f"{weather} weather, and {luggage} luggage."
        ),
    }


def parse_commuter_query(
    query: str, corridors: list[dict[str, Any]], preferred_city: str = ""
) -> tuple[dict[str, Any], str]:
    """Parses a natural-language or Cameroonian Pidgin query into structured estimator parameters."""
    deterministic = parse_query_deterministic(query, corridors, preferred_city)
    client = _get_gemini_client()
    if client is None or types is None:
        return deterministic, "offline_fallback"

    try:
        model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
        corridor_list = [
            {
                "id": c["id"],
                "city": c["city"],
                "origin": c["origin"],
                "destination": c["destination"],
            }
            for c in corridors
        ]

        prompt = f"""You are FairFare Cameroon, a local transport assistant fluent in Cameroonian English, Pidgin, and French.
Map the commuter's message to the single best matching corridorId from the JSON list below.
Allowed enums:
- rideType: "shared_taxi" | "private_drop" | "moto_bike"
- timeOfDay: "day" | "rush_hour" | "night"
- weather: "clear" | "rain"
- luggage: "none" | "medium" | "heavy"
If the commuter mentions a driver's asking price (e.g. "driver say 1500"), put that integer in quotedPriceFcfa, otherwise null.
Corridors: {json.dumps(corridor_list)}
Preferred city fallback: {preferred_city or "Bamenda"}
Commuter message: "{query}" """

        schema = {
            "type": "OBJECT",
            "properties": {
                "corridorId": {"type": "INTEGER"},
                "city": {"type": "STRING"},
                "rideType": {"type": "STRING"},
                "timeOfDay": {"type": "STRING"},
                "weather": {"type": "STRING"},
                "luggage": {"type": "STRING"},
                "quotedPriceFcfa": {"type": "INTEGER", "nullable": True},
                "explanation": {"type": "STRING"},
            },
            "required": [
                "corridorId",
                "city",
                "rideType",
                "timeOfDay",
                "weather",
                "luggage",
                "explanation",
            ],
        }

        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=schema,
            ),
        )
        parsed_json = json.loads(response.text)

        valid_corridor = next(
            (c for c in corridors if c["id"] == int(parsed_json.get("corridorId", -1))),
            next((c for c in corridors if c["id"] == deterministic["corridorId"]), corridors[0]),
        )

        ride_type = (
            parsed_json.get("rideType")
            if parsed_json.get("rideType") in ("shared_taxi", "private_drop", "moto_bike")
            else deterministic["rideType"]
        )
        time_of_day = (
            parsed_json.get("timeOfDay")
            if parsed_json.get("timeOfDay") in ("day", "rush_hour", "night")
            else deterministic["timeOfDay"]
        )
        weather = (
            parsed_json.get("weather")
            if parsed_json.get("weather") in ("clear", "rain")
            else deterministic["weather"]
        )
        luggage = (
            parsed_json.get("luggage")
            if parsed_json.get("luggage") in ("none", "medium", "heavy")
            else deterministic["luggage"]
        )

        quoted_raw = parsed_json.get("quotedPriceFcfa")
        quoted_price = (
            int(quoted_raw)
            if quoted_raw is not None and int(quoted_raw) > 0
            else deterministic["quotedPriceFcfa"]
        )

        return (
            {
                "city": valid_corridor["city"],
                "corridorId": valid_corridor["id"],
                "rideType": ride_type,
                "timeOfDay": time_of_day,
                "weather": weather,
                "luggage": luggage,
                "quotedPriceFcfa": quoted_price,
                "splitRouteMentioned": deterministic["splitRouteMentioned"],
                "explanation": parsed_json.get("explanation") or deterministic["explanation"],
            },
            "gemini_live",
        )
    except Exception as exc:  # pragma: no cover - runtime safety fallback
        print(f"[Gemini parse fallback]: {exc}")
        return deterministic, "offline_fallback"


def build_deterministic_negotiation_lines(
    corridor: dict[str, Any],
    brackets: dict[str, Any],
    quote_evaluation: dict[str, Any] | None,
    active_events: list[dict[str, Any]] | None,
    weather: str,
    luggage: str,
) -> dict[str, str]:
    """Builds deterministic trilingual negotiation lines for instant offline use."""
    target = (
        quote_evaluation["counterOfferFcfa"]
        if quote_evaluation
        else brackets["standard_fcfa"]
    )
    dest_short = corridor["destination"].split("(")[0].strip()
    has_event = bool(active_events)

    if has_event:
        reason_en = "even with event traffic"
    elif weather == "rain":
        reason_en = "even with the rain"
    elif luggage == "heavy":
        reason_en = "including my luggage"
    else:
        reason_en = "on this route"

    load_pidgin = "with my load " if luggage == "heavy" else ""
    bag_fr = "avec bagage " if luggage == "heavy" else ""

    return {
        "en": f"Boss, the fair student fare to {dest_short} {reason_en} is around {target} FCFA — let's do {target} FCFA direct.",
        "pidgin": f"Chief, abeg {dest_short} na {target} francs straight {load_pidgin}— make I enter for {target} FCFA.",
        "fr": f"Patron, le tarif normal jusqu'à {dest_short} {bag_fr}est autour de {target} FCFA — on fait {target} FCFA direct ?",
    }


def generate_negotiation_lines(
    corridor: dict[str, Any],
    ride_type: str,
    brackets: dict[str, Any],
    quote_evaluation: dict[str, Any] | None,
    active_events: list[dict[str, Any]] | None,
    weather: str,
    luggage: str,
    time_of_day: str,
) -> tuple[dict[str, str], str]:
    """Generates polite 1-sentence negotiation lines in English, Pidgin, and French."""
    fallback = build_deterministic_negotiation_lines(
        corridor=corridor,
        brackets=brackets,
        quote_evaluation=quote_evaluation,
        active_events=active_events,
        weather=weather,
        luggage=luggage,
    )

    client = _get_gemini_client()
    if client is None or types is None:
        return fallback, "offline_fallback"

    try:
        model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
        target = (
            quote_evaluation["counterOfferFcfa"]
            if quote_evaluation
            else brackets["standard_fcfa"]
        )
        event_name = active_events[0]["event_name"] if active_events else "none"

        prompt = f"""Write polite, respectful, street-smart 1-sentence taxi negotiation lines for a Cameroonian student or commuter to show or say to a taxi/okada driver.
Route: {corridor['origin']} to {corridor['destination']} ({corridor['city']})
Ride type: {ride_type}
Target fair fare: {target} FCFA (Range {brackets['standard_low_fcfa']}-{brackets['standard_high_fcfa']} FCFA)
Conditions: weather={weather}, luggage={luggage}, time={time_of_day}, activeEvent={event_name}
Return concise 1-sentence lines in:
- en (Cameroonian English)
- pidgin (natural Cameroonian Pidgin English)
- fr (natural Cameroonian French)"""

        schema = {
            "type": "OBJECT",
            "properties": {
                "en": {"type": "STRING"},
                "pidgin": {"type": "STRING"},
                "fr": {"type": "STRING"},
            },
            "required": ["en", "pidgin", "fr"],
        }

        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=schema,
            ),
        )
        data = json.loads(response.text)
        return (
            {
                "en": data.get("en") or fallback["en"],
                "pidgin": data.get("pidgin") or fallback["pidgin"],
                "fr": data.get("fr") or fallback["fr"],
            },
            "gemini_live",
        )
    except Exception as exc:  # pragma: no cover - runtime safety fallback
        print(f"[Gemini negotiation fallback]: {exc}")
        return fallback, "offline_fallback"
