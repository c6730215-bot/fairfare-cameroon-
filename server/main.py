"""FastAPI application entry point for FairFare Cameroon."""

from __future__ import annotations

import os
import sys
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from db.database import init_db
from routes.api import router as api_router

root_env = ROOT_DIR / ".env"
server_env = BASE_DIR / ".env"
if root_env.exists():
    load_dotenv(root_env)
elif server_env.exists():
    load_dotenv(server_env)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="FairFare Cameroon API",
    description="Zero-Friction AI Commuter & Student Fare Shield (Bamenda, Buea, Yaoundé, Douala)",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)

# Serve built React frontend in production if client/dist exists;
# otherwise serve the zero-dependency standalone web UI at / so the app
# works immediately in a browser even without Node.js/Vite installed.
dist_dir = ROOT_DIR / "client" / "dist"
fallback_html = BASE_DIR / "static" / "index.html"

if dist_dir.exists():
    assets_dir = dist_dir / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        candidate = dist_dir / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(dist_dir / "index.html")
elif fallback_html.exists():
    @app.get("/")
    def serve_standalone_ui():
        return FileResponse(fallback_html)


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "3001"))
    uvicorn.run("main:app", host="127.0.0.1", port=port, reload=True, app_dir=str(BASE_DIR))
