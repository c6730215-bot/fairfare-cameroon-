# FairFare Cameroon — Zero-Friction AI Commuter & Student Fare Shield

> **AI for Humanity Hackathon (AI for Social Good / Accessibility Track)**
> Instant FCFA taxi, private drop, and okada fare protection across **Bamenda, Buea, Yaoundé, and Douala** — with **zero login**, real **Gemini AI** reasoning, **offline resilience**, and explicit **Responsible AI** guardrails.

---

## Quick Setup & Run Locally

### Prerequisites
- **Python 3.11+** (with `pip`) for the FastAPI + `sqlite3` backend
- **Node.js 18+ (LTS)** and **npm** for the React + Vite frontend
- Optional: A **Google Gemini API Key** (`GEMINI_API_KEY`). If omitted, FairFare's deterministic Cameroonian Pidgin/English smart engine runs automatically offline.

### 1. Configure Environment
```bash
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY (optional)
```

### 2. Install Backend & Frontend Dependencies
```bash
# Backend (Python FastAPI + sqlite3 + google-genai)
python -m venv server/.venv
.\server\.venv\Scripts\Activate.ps1
pip install -r server/requirements.txt

# Frontend (React + Vite + Tailwind)
npm --prefix client install
```

### 3. Run Backend + Frontend Together
```bash
# Terminal 1: FastAPI backend (http://localhost:3001, docs at /docs)
.\server\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 3001 --app-dir server

# Terminal 2: React + Vite frontend (http://localhost:5173)
npm --prefix client run dev
```
Or run both with one command once `client` dependencies are installed:
```bash
python scripts/dev.py
```
- **Frontend (Vite + React + Tailwind):** `http://localhost:5173`
- **Backend (FastAPI + Python sqlite3 + Gemini):** `http://localhost:3001` (OpenAPI docs at `http://localhost:3001/docs`)
- SQLite (`server/data/fairfare.db`) automatically creates all tables and seeds 4 cities, 16 student corridors, campus/holiday events, and 12 recent commuter reports on first boot.

### Production Build
```bash
npm --prefix client run build
.\server\.venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 3001 --app-dir server
```

---

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/bootstrap` | Returns cities, CSPH fuel/road status, 16 corridors, active events, recent verified reports, and city summary stats (cached in `localStorage` on frontend). |
| `POST` | `/api/parse-query` | Uses Gemini structured JSON (or deterministic Pidgin/English fallback) to parse messy real-world commuter queries into structured estimator parameters + immediate fare & quote verdict. |
| `POST` | `/api/estimate` | Computes 3 FCFA brackets (Off-Peak, Standard Fair Bracket, Peak Surge Ceiling) rounded to 50 FCFA, evaluates driver quotes, checks Demi-Terrain split routes, and generates EN/Pidgin/FR negotiation tips. |
| `POST` | `/api/reports` | Zero-login 1-tap commuter fare submission protected by the `0.5x–3.0x` Responsible AI Outlier Shield and anonymous session rate limiting. |
| `POST` | `/api/pulse` | Anonymous community voting for **Fuel Queue** or **Graduation / Event Traffic** surges per city. |

---

## Devpost Submission Sections

### Inspiration
Every morning and evening at noisy junctions like **Mile 4 Nkwen (Bamenda)**, **Mile 17 (Buea)**, **Melen / Ngoa-Ekellé (Yaoundé)**, and **Ndokotti / PK8 (Douala)**, university students, new arrivals, and commuters face sudden fare hikes triggered by rain, fuel queues, graduation ceremonies, or *demi-terrain* (split-route) tactics. Existing fare apps fail in the street because they require account signups, heavy maps, or constant 4G connectivity—when a commuter has 5 seconds at a taxi window.

We built **FairFare Cameroon** to give anyone an immediate, trustworthy FCFA fare shield in one tap, with zero login friction.

### What It Does
- **Ask FairFare AI Bar (English & Cameroonian Pidgin):** Type natural street situations like *"I dey Mile 4 with two big boxes going Bambili at 8 PM and rain dey fall, driver say 1500"*. Gemini parses city, corridor, ride type, time, weather, luggage, and driver quote, then immediately shows whether the quote is **Fair**, **Slightly High**, or an **Overcharge Alert**.
- **Dynamic 5-Factor Fare Bracket Engine (FCFA):** Computes **Low / Off-Peak**, **Standard Fair Bracket**, and **Peak / Surge Ceiling** rounded to the nearest **50 FCFA**, combining:
  1. Student corridor baselines across Bamenda, Buea, Yaoundé, and Douala
  2. Daily CSPH pump benchmarks (`840 FCFA` Super / `828 FCFA` Gasoil) + live street supply & road status
  3. Academic & seasonal event surge detection (UBa Graduation in Bambili, UB Convocation in Molyko, Semester Resumption, December Holiday Rush)
  4. *Demi-Terrain* split-route warnings comparing direct shared/drop cost vs. 2-leg split cost
  5. Time (`Day`, `Rush Hour`, `Night`), `Rain`, and `Luggage` modifiers
- **One-Tap "Show Driver / Street Card":** Enlarges the Fair Bracket in high contrast alongside a polite 1-sentence negotiation line toggleable between **Pidgin**, **English**, and **French**.
- **Am I Being Overcharged? Live Quote Checker:** Visual Green / Amber / Red gauge with a polite counter-offer amount.
- **Crowdsourced Fare Pulse & City Transparency Dashboard:** 1-tap anonymous fare reporting and live Fuel Queue / Event Traffic pulse buttons without accounts or sign-ins.

### How We Built It
- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons, and `localStorage` caching + a client-side mirror of the 5-factor fare engine so the app works even offline.
- **Backend:** Python 3, FastAPI, Uvicorn, and Python's built-in `sqlite3` with automatic schema creation and rich Cameroonian seed data (`city_fuel_status`, `student_corridors`, `campus_events`, `fare_reports`, `community_pulses`).
- **AI Engine:** Google Gemini (`google-genai`) with `response_mime_type="application/json"` and strict `response_schema` for reliable extraction and trilingual negotiation tips, paired with a deterministic Cameroonian Pidgin/English fallback engine.

### Challenges We Ran Into
- **Handling Cameroonian Pidgin & Local Landmarks Reliably:** Expressions like *"I dey Mile 4"*, *"rain dey fall"*, *"big box"*, and *"stop at PK8"* mix English, Pidgin, and French place names. Combining Gemini JSON schemas with a local landmark alias matcher ensured consistent accuracy both online and offline.
- **Preventing Compounding Surge Explosions:** Multiplying fuel scarcity, event surge, night, and rain simultaneously can over-inflate fares unrealistically. We tuned a capped context multiplier and rounded brackets to **50 FCFA** to match real coin/note pricing on the street.
- **Low-Bandwidth & Zero-Login Anti-Spam:** Protecting community reports without user accounts required building an anonymous `localStorage` UUID rate limiter paired with strict route-level price bounds.

### What's Next
- **PWA Service Worker & USSD/SMS Gateway:** Full offline installability and SMS/WhatsApp bot lookup for feature-phone commuters.
- **Driver-Side Co-op Verification:** Partnering with campus student unions and transport syndicates to verify seasonal baseline updates.
- **Expanded Regional Corridors:** Extending coverage to Dschang, Ngaoundéré, Maroua, and Garoua university towns.

### Responsible AI Considerations
1. **Explicit Advisory Disclaimer:** FairFare clearly states that FCFA brackets are community-informed guidance reflecting CSPH fuel rates and observed conditions—not legally binding municipal tariffs—and avoids adversarial confrontation language in driver-facing lines.
2. **Outlier & Manipulation Shield (`0.5x–3.0x`):** The backend automatically rejects troll or spam fare submissions outside `0.5x–3.0x` of the route baseline, protecting city averages from coordinated price manipulation.
3. **Zero-Login Privacy:** FairFare collects **zero** names, emails, phone numbers, passwords, or GPS coordinates. Only an anonymous browser UUID is stored locally for anti-spam rate limiting.
4. **Transparent AI Fallback:** The UI explicitly indicates whether responses come from **Gemini Live AI** or the **Offline Smart Engine**, preventing silent failures in low-connectivity zones.
