from __future__ import annotations
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent

try:
    from dotenv import load_dotenv
    load_dotenv(BASE_DIR.parent / ".env")
except ImportError:
    pass

# Support serverless read-only environments (e.g. Vercel / AWS Lambda)
if os.getenv("VERCEL") or os.getenv("AWS_LAMBDA_FUNCTION_NAME"):
    DATA_DIR = Path("/tmp/data")
else:
    DATA_DIR = BASE_DIR / "data"

try:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
except Exception:
    DATA_DIR = Path("/tmp/data")
    DATA_DIR.mkdir(parents=True, exist_ok=True)

DB_PATH = DATA_DIR / "orbital_monitor.db"
CELESTRAK_BASE_URL = os.getenv("CELESTRAK_BASE_URL", "https://celestrak.org/NORAD/elements/gp.php")
CELESTRAK_CACHE_TTL_HOURS = int(os.getenv("CELESTRAK_CACHE_TTL_HOURS", "6"))
USER_AGENT = "OrbitalDebrisMonitor/1.0 (academic-research; contact@example.org)"

DEFAULT_PROJECTION_DAYS = 5
DEFAULT_TIME_STEP_SECONDS = 60
DEFAULT_SCREEN_RADIUS_KM = 100.0
DEFAULT_BASELINE_RADIUS_KM = 25.0

