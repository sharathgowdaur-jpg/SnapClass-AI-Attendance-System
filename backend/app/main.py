from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from postgrest.exceptions import APIError as PostgrestAPIError

from app.config import get_settings
from app.pipelines.face_pipeline import is_face_ml_available
from app.pipelines.voice_pipeline import is_voice_ml_available
from app.routers import attendance, auth, student, teacher

settings = get_settings()

app = FastAPI(
    title="SnapClass AI Attendance API",
    description="FastAPI backend for SnapClass — AI FaceID & VoiceID Attendance System.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(self), microphone=(self)")
    return response

app.include_router(auth.router)
app.include_router(teacher.router)
app.include_router(student.router)
app.include_router(attendance.router)


@app.exception_handler(PostgrestAPIError)
async def handle_postgrest_error(_request: Request, exc: PostgrestAPIError):
    payload = exc.json() if hasattr(exc, "json") else {}
    code = payload.get("code") if isinstance(payload, dict) else None
    message = payload.get("message") if isinstance(payload, dict) else str(exc)

    if code == "PGRST205":
        return JSONResponse(
            status_code=503,
            content={
                "detail": "Database tables are missing in Supabase. Please run backend/supabase_schema.sql in the Supabase SQL Editor."
            },
        )
    if code == "23505":
        return JSONResponse(
            status_code=409,
            content={"detail": "A record with this unique value already exists."},
        )
    return JSONResponse(
        status_code=502,
        content={"detail": f"Database error: {message or 'Unexpected database error.'}"},
    )


@app.get("/")
def root():
    return {
        "service": "SnapClass API",
        "version": "2.0.0",
        "docs": "/docs",
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "supabase_configured": settings.is_supabase_configured,
        "face_ml_available": is_face_ml_available(),
        "voice_ml_available": is_voice_ml_available(),
    }
