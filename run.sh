#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

PORT="${PORT:-8000}"
URL="http://127.0.0.1:${PORT}"

if command -v python3 >/dev/null 2>&1; then
    PYTHON_BIN="python3"
elif command -v python >/dev/null 2>&1; then
    PYTHON_BIN="python"
else
    echo "Error: Python 3 is not installed. Please install Python 3.10+ and try again." >&2
    exit 1
fi

if [ ! -x ".venv/bin/python" ]; then
    echo "Creating virtual environment (.venv)..."
    "$PYTHON_BIN" -m venv .venv
fi

if ! .venv/bin/python -c "import django, PIL" >/dev/null 2>&1; then
    echo "Installing dependencies from requirements.txt..."
    .venv/bin/python -m pip install -r requirements.txt
fi

if [ -z "${NO_BROWSER:-}" ]; then
    (
        sleep 1.5
        if command -v xdg-open >/dev/null 2>&1; then
            xdg-open "$URL" >/dev/null 2>&1 || true
        elif command -v open >/dev/null 2>&1; then
            open "$URL" >/dev/null 2>&1 || true
        fi
    ) &
fi

echo "Starting Profile Card Generator at ${URL} — press Ctrl+C to stop."
exec .venv/bin/python manage.py runserver "127.0.0.1:${PORT}" --noreload
