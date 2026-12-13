"""Cross-platform launcher for FastAPI backend + web UI (port 3001) and optional Vite dev server (port 5173)."""

from __future__ import annotations

import os
import shutil
import signal
import subprocess
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
SERVER_DIR = ROOT_DIR / "server"
CLIENT_DIR = ROOT_DIR / "client"


def _find_python() -> str:
    venv_win = SERVER_DIR / ".venv" / "Scripts" / "python.exe"
    venv_unix = SERVER_DIR / ".venv" / "bin" / "python"
    if venv_win.exists():
        return str(venv_win)
    if venv_unix.exists():
        return str(venv_unix)
    return sys.executable


def main() -> None:
    python_exe = _find_python()
    port = os.getenv("PORT", "3001")

    procs: list[subprocess.Popen] = []

    server_proc = subprocess.Popen(
        [python_exe, "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", port, "--reload"],
        cwd=str(SERVER_DIR),
    )
    procs.append(server_proc)

    npm_cmd = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if npm_cmd and (CLIENT_DIR / "node_modules").exists():
        client_proc = subprocess.Popen(
            [npm_cmd, "--prefix", str(CLIENT_DIR), "run", "dev"],
            cwd=str(ROOT_DIR),
        )
        procs.append(client_proc)
        print(f"[FairFare] Vite UI: http://localhost:5173 | FastAPI: http://127.0.0.1:{port}")
    else:
        print(
            f"[FairFare] Open the web interface now at: http://127.0.0.1:{port}/ "
            f"(API docs at http://127.0.0.1:{port}/docs)"
        )

    def shutdown(*_args):
        for p in procs:
            if p.poll() is None:
                p.terminate()
        sys.exit(0)

    signal.signal(signal.SIGINT, shutdown)
    signal.signal(signal.SIGTERM, shutdown)

    for p in procs:
        p.wait()


if __name__ == "__main__":
    main()
