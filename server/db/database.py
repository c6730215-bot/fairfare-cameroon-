"""SQLite database initialization and connection management using Python's built-in sqlite3."""

from __future__ import annotations

import sqlite3
from pathlib import Path

from db.seed import seed_database

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
DB_PATH = DATA_DIR / "fairfare.db"
_DB_READY = False


def get_connection() -> sqlite3.Connection:
    """Returns a configured sqlite3 connection with Row factory and foreign keys enabled."""
    if not _DB_READY or not DB_PATH.exists():
        init_db()
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db() -> None:
    """Creates all required SQLite tables and runs idempotent Cameroonian seed data on startup."""
    global _DB_READY
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS city_fuel_status (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                city TEXT NOT NULL UNIQUE,
                super_fcfa INTEGER NOT NULL DEFAULT 840,
                gasoil_fcfa INTEGER NOT NULL DEFAULT 828,
                supply_status TEXT NOT NULL DEFAULT 'Normal',
                road_condition TEXT NOT NULL DEFAULT 'Normal',
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS student_corridors (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                city TEXT NOT NULL,
                origin TEXT NOT NULL,
                destination TEXT NOT NULL,
                corridor_tag TEXT NOT NULL,
                distance_km REAL NOT NULL,
                base_shared_fcfa INTEGER NOT NULL,
                base_drop_fcfa INTEGER NOT NULL,
                base_bike_fcfa INTEGER NOT NULL,
                split_route_note TEXT
            );

            CREATE TABLE IF NOT EXISTS campus_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                city TEXT NOT NULL,
                corridor_tag TEXT NOT NULL,
                event_name TEXT NOT NULL,
                start_date TEXT NOT NULL,
                end_date TEXT NOT NULL,
                surge_multiplier REAL NOT NULL DEFAULT 1.5,
                is_active INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS fare_reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                city TEXT NOT NULL,
                corridor_id INTEGER NOT NULL,
                ride_type TEXT NOT NULL,
                amount_paid_fcfa INTEGER NOT NULL,
                had_luggage INTEGER NOT NULL DEFAULT 0,
                event_flagged INTEGER NOT NULL DEFAULT 0,
                verdict TEXT NOT NULL,
                session_token TEXT,
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                FOREIGN KEY (corridor_id) REFERENCES student_corridors(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS community_pulses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                city TEXT NOT NULL,
                pulse_type TEXT NOT NULL,
                session_token TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
            """
        )
        conn.commit()
        seed_database(conn)
        _DB_READY = True
    finally:
        conn.close()
