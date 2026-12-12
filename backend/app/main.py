from __future__ import annotations
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from .db.database import init_db
from .api import events, runs, copilot, scenario_lab, risk, historical
from .ml.service import load_ml_models

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize SQLite database tables and load ML models once at startup
    await init_db()
    load_ml_models()
    yield

app = FastAPI(
    title="Orbital Debris Breakup Risk Monitor API",
    version="1.0.0",
    description="REST API for orbital debris simulation, multi-day SGP4 propagation, close-approach screening, and risk ranking.",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"]
)

app.include_router(events.router)
app.include_router(runs.router)
app.include_router(copilot.router)
app.include_router(scenario_lab.router)
app.include_router(risk.router)
app.include_router(historical.router)

def _serve_download_file(filename: str, media_type: str):
    path = os.path.abspath(f"public/{filename}")
    if not os.path.exists(path):
        path = os.path.abspath(filename)
    if os.path.exists(path):
        return FileResponse(path, media_type=media_type, filename=filename)
    return {"error": "File not found"}


@app.get("/download/astrea_presentation_screenshots.zip")
@app.get("/api/download/astrea_presentation_screenshots.zip")
async def download_screenshots():
    return _serve_download_file("astrea_presentation_screenshots.zip", "application/zip")


@app.get("/download/ASTREA_Complete_Technical_Documentation.pdf")
@app.get("/api/download/ASTREA_Complete_Technical_Documentation.pdf")
async def download_documentation_pdf():
    return _serve_download_file("ASTREA_Complete_Technical_Documentation.pdf", "application/pdf")


@app.get("/download/ASTREA_Judge_Presentation_Guide.pdf")
@app.get("/api/download/ASTREA_Judge_Presentation_Guide.pdf")
async def download_judge_guide_pdf():
    return _serve_download_file("ASTREA_Judge_Presentation_Guide.pdf", "application/pdf")

@app.get("/")
async def root():
    return {
        "service": "Orbital Debris Breakup Risk Monitor API",
        "version": "1.0.0",
        "status": "operational",
        "documentation": "/docs",
        "endpoints": {
            "events": "/events",
            "runs": "/runs",
            "evaluation": "/evaluation"
        }
    }
