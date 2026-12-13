"""Idempotent Cameroonian seed data for cities, corridors, campus events, and recent fare reports."""

from __future__ import annotations

import sqlite3


def seed_database(conn: sqlite3.Connection) -> None:
    """Seeds initial data into empty tables on application startup."""
    city_count = conn.execute("SELECT COUNT(*) FROM city_fuel_status").fetchone()[0]
    if city_count == 0:
        cities = [
            ("Bamenda", 840, 828, "Long Station Queues", "Normal"),
            ("Buea", 840, 828, "Normal", "Heavy Gridlock"),
            ("Yaoundé", 840, 828, "Normal", "Heavy Gridlock"),
            ("Douala", 840, 828, "Normal", "Heavy Gridlock"),
        ]
        conn.executemany(
            """
            INSERT INTO city_fuel_status (
                city, super_fcfa, gasoil_fcfa, supply_status, road_condition, updated_at
            )
            VALUES (?, ?, ?, ?, ?, datetime('now'))
            """,
            cities,
        )

    corridor_count = conn.execute("SELECT COUNT(*) FROM student_corridors").fetchone()[0]
    if corridor_count == 0:
        corridors = [
            # Bamenda
            (
                "Bamenda",
                "Mile 4 Nkwen",
                "Bambili (UBa Gate)",
                "uba-bambili",
                10.5,
                500,
                2500,
                700,
                "Demi-Terrain Alert: During rush hour or events, drivers split Mile 4 -> Bambui Three Corners -> UBa Gate (2 legs). Direct shared taxi should stay near 500-750 FCFA off-event.",
            ),
            (
                "Bamenda",
                "Commercial Ave / City Chemist",
                "Bambili (UBa Gate)",
                "uba-bambili",
                14.8,
                750,
                3500,
                1000,
                'Demi-Terrain Alert: Drivers often stop at Mile 4 Park requiring a second taxi to Bambili (totaling 900-1,100 FCFA). Ask "Direct Bambili?" before boarding.',
            ),
            (
                "Bamenda",
                "Mile 2 Nkwen / Foncha",
                "Bambili (UBa Gate)",
                "uba-bambili",
                12.2,
                550,
                3000,
                800,
                "May split at Mile 4 Nkwen during evening rush; verify single-leg fare before sitting.",
            ),
            (
                "Bamenda",
                "Up Station",
                "Commercial Ave",
                "bamenda-town",
                4.1,
                400,
                1500,
                350,
                None,
            ),
            # Buea
            (
                "Buea",
                "Mile 17 Motor Park",
                "Molyko (UB Junction)",
                "ub-molyko",
                5.4,
                350,
                1500,
                400,
                "Demi-Terrain Alert: In heavy Mile 17 congestion, some cabs drop at Check Point / Las Vegas instead of UB Junction.",
            ),
            (
                "Buea",
                "Molyko (UB Junction)",
                "Checkpoint / Great Soppo / Buea Town",
                "ub-molyko",
                6.8,
                450,
                2000,
                500,
                "Drivers sometimes split Molyko -> Clerks Quarters -> Buea Town; clarify full destination first.",
            ),
            (
                "Buea",
                "Bonduma / Mayor Street",
                "UB Junction (Molyko)",
                "ub-molyko",
                3.6,
                300,
                1200,
                300,
                None,
            ),
            (
                "Buea",
                "Molyko (UB Junction)",
                "Muea Market",
                "buea-muea",
                4.9,
                350,
                1500,
                400,
                None,
            ),
            # Yaoundé
            (
                "Yaoundé",
                "Melen / Obili",
                "Ngoa-Ekellé (UY1)",
                "uy1-ngoa",
                3.4,
                300,
                1200,
                300,
                None,
            ),
            (
                "Yaoundé",
                "Poste Centrale / Mokolo",
                "Ngoa-Ekellé (UY1)",
                "uy1-ngoa",
                4.5,
                350,
                1500,
                350,
                "Watch for drivers cutting short at Château / Rond-Point Express during 5 PM gridlock.",
            ),
            (
                "Yaoundé",
                "Omnisports / Ngousso",
                "Soa (UY2 Campus)",
                "uy2-soa",
                15.2,
                550,
                3500,
                900,
                "Demi-Terrain Alert: Taxis frequently split at Nkolfoulou or Carrefour Soa; budget 200-300 FCFA extra if changing cars.",
            ),
            (
                "Yaoundé",
                "Biyem-Assi",
                "Melen / Ngoa-Ekellé (UY1)",
                "uy1-ngoa",
                4.8,
                350,
                1500,
                350,
                None,
            ),
            # Douala
            (
                "Douala",
                "Ndokotti",
                "Ange Raphaël (UD Campus 1) / Akwa",
                "ud-campus1",
                4.9,
                350,
                1500,
                350,
                None,
            ),
            (
                "Douala",
                "Ndokotti / Village",
                "PK14 / Logbessou (UD Campus 2)",
                "ud-logbessou",
                11.8,
                550,
                3500,
                800,
                "Demi-Terrain Alert: Classic split at PK8 or PK10! Drivers ask 350 FCFA to PK8 then another 300-350 FCFA to Logbessou Campus 2.",
            ),
            (
                "Douala",
                "Bonamoussadi / Makepe",
                "Logbessou (UD Campus 2)",
                "ud-logbessou",
                9.2,
                500,
                3000,
                650,
                "Demi-Terrain Alert: Often split at Carrefour Makepe Missoke or PK12.",
            ),
            (
                "Douala",
                "Bonabéri (Rail)",
                "Deido / Ndokotti",
                "douala-bridge",
                8.6,
                450,
                2500,
                600,
                "Wouri Bridge bottleneck can trigger split drops at Rond-Point Deido.",
            ),
        ]
        conn.executemany(
            """
            INSERT INTO student_corridors (
                city, origin, destination, corridor_tag, distance_km,
                base_shared_fcfa, base_drop_fcfa, base_bike_fcfa, split_route_note
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            corridors,
        )

    event_count = conn.execute("SELECT COUNT(*) FROM campus_events").fetchone()[0]
    if event_count == 0:
        events = [
            (
                "Bamenda",
                "uba-bambili",
                "UBa Graduation & Matriculation Rush (Bambili)",
                "2026-12-10",
                "2026-12-20",
                1.6,
                1,
            ),
            (
                "Buea",
                "ub-molyko",
                "UB Convocation & Matriculation Traffic (Molyko)",
                "2026-12-01",
                "2026-12-18",
                1.5,
                1,
            ),
            (
                "Yaoundé",
                "ALL",
                "Semester Resumption & Exam Rush",
                "2026-10-01",
                "2026-10-20",
                1.35,
                0,
            ),
            (
                "Douala",
                "ALL",
                "December Holiday & Market Travel Rush",
                "2026-12-12",
                "2027-01-05",
                1.4,
                1,
            ),
        ]
        conn.executemany(
            """
            INSERT INTO campus_events (
                city, corridor_tag, event_name, start_date, end_date, surge_multiplier, is_active
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            events,
        )

    report_count = conn.execute("SELECT COUNT(*) FROM fare_reports").fetchone()[0]
    if report_count == 0:
        seed_specs = [
            ("Bamenda", "Mile 4%", "shared_taxi", 850, 0, 1, "Fair Price", "-18 minutes"),
            ("Bamenda", "Commercial Ave%", "shared_taxi", 1000, 1, 1, "Fair Price", "-42 minutes"),
            ("Bamenda", "Mile 2%", "moto_bike", 1200, 0, 1, "Slightly High", "-2 hours"),
            ("Buea", "Mile 17%", "shared_taxi", 500, 0, 1, "Fair Price", "-25 minutes"),
            ("Buea", "Bonduma%", "shared_taxi", 350, 0, 0, "Fair Price", "-1 hour"),
            ("Buea", "Molyko (UB Junction)%", "shared_taxi", 750, 0, 1, "Overcharge Alert", "-3 hours"),
            ("Yaoundé", "Melen%", "shared_taxi", 300, 0, 0, "Fair Price", "-15 minutes"),
            ("Yaoundé", "Omnisports%", "shared_taxi", 650, 1, 0, "Fair Price", "-50 minutes"),
            ("Yaoundé", "Poste Centrale%", "private_drop", 2000, 0, 0, "Slightly High", "-4 hours"),
            ("Douala", "Ndokotti / Village%", "shared_taxi", 700, 0, 1, "Fair Price", "-12 minutes"),
            ("Douala", "Ndokotti", "shared_taxi", 400, 0, 1, "Fair Price", "-38 minutes"),
            ("Douala", "Bonabéri%", "shared_taxi", 900, 1, 1, "Slightly High", "-95 minutes"),
        ]
        for city, origin_like, ride_type, amount, luggage, event_flag, verdict, offset in seed_specs:
            row = conn.execute(
                "SELECT id FROM student_corridors WHERE city = ? AND origin LIKE ? LIMIT 1",
                (city, origin_like),
            ).fetchone()
            if row:
                conn.execute(
                    """
                    INSERT INTO fare_reports (
                        city, corridor_id, ride_type, amount_paid_fcfa,
                        had_luggage, event_flagged, verdict, session_token, created_at
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, 'seed-system', datetime('now', ?))
                    """,
                    (city, row["id"], ride_type, amount, luggage, event_flag, verdict, offset),
                )

    conn.commit()
