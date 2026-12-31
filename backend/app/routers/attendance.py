from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from app.config import get_settings
from app.database import (
    create_attendance_logs,
    get_enrolled_students_for_subject,
    get_subject_by_id,
)
from app.pipelines.face_pipeline import decode_image_bytes, predict_attendance
from app.pipelines.voice_pipeline import is_voice_ml_available, process_bulk_audio
from app.schemas import (
    AttendanceAnalysisResponse,
    AttendanceLogDraft,
    AttendanceResultRow,
    ConfirmAttendanceRequest,
)
from app.security import require_teacher

router = APIRouter(prefix="/api/attendance", tags=["Attendance"])


ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
ALLOWED_AUDIO_TYPES = {
    "audio/wav",
    "audio/x-wav",
    "audio/mpeg",
    "audio/mp3",
    "audio/webm",
    "audio/ogg",
    "audio/mp4",
    "audio/aac",
    "audio/flac",
    "audio/x-m4a",
    "video/webm",
    "video/mp4",
}


def _base_mime(content_type: str | None) -> str:
    return (content_type or "").split(";")[0].strip().lower()


def _verify_teacher_subject(subject_id: int, teacher_id: int) -> dict:
    subject = get_subject_by_id(subject_id)
    if not subject or int(subject["teacher_id"]) != teacher_id:
        raise HTTPException(status_code=404, detail="Subject not found.")
    return subject


@router.post("/analyze-face", response_model=AttendanceAnalysisResponse)
async def analyze_face_attendance(
    subject_id: int = Form(...),
    photos: List[UploadFile] = File(...),
    user: dict = Depends(require_teacher),
):
    settings = get_settings()
    _verify_teacher_subject(subject_id, user["user_id"])

    if not photos:
        raise HTTPException(status_code=400, detail="Please add at least one classroom photo.")
    if len(photos) > settings.max_images_per_scan:
        raise HTTPException(
            status_code=400,
            detail=f"You can scan up to {settings.max_images_per_scan} photos at a time.",
        )

    enrolled_students = get_enrolled_students_for_subject(subject_id, include_embeddings=False)
    if not enrolled_students:
        raise HTTPException(status_code=400, detail="No students are enrolled in this course yet.")

    max_bytes = settings.max_image_upload_mb * 1024 * 1024
    all_detected_ids: dict[int, List[str]] = {}
    total_faces = 0

    for idx, photo in enumerate(photos):
        img_mime = _base_mime(photo.content_type)
        if img_mime and img_mime not in ALLOWED_IMAGE_TYPES:
            raise HTTPException(status_code=415, detail=f"Photo {idx + 1} has unsupported image type.")
        image_bytes = await photo.read()
        if not image_bytes:
            continue
        if len(image_bytes) > max_bytes:
            raise HTTPException(
                status_code=413,
                detail=f"Photo {idx + 1} exceeds maximum size of {settings.max_image_upload_mb} MB.",
            )
        try:
            img_np = decode_image_bytes(image_bytes)
            detected, _all_ids, num_faces = predict_attendance(img_np)
            total_faces += num_faces
        except ImportError:
            raise HTTPException(
                status_code=503,
                detail="Face recognition ML libraries are not installed on this server.",
            )
        except Exception:
            raise HTTPException(status_code=400, detail=f"Could not process photo {idx + 1}. Please upload a valid image.")

        for sid in detected.keys():
            all_detected_ids.setdefault(int(sid), []).append(f"Photo {idx + 1}")

    current_timestamp = datetime.now().strftime("%Y-%m-%dT%H:%M:%S")
    results: List[AttendanceResultRow] = []
    logs: List[AttendanceLogDraft] = []

    for student in enrolled_students:
        sid = int(student["student_id"])
        sources = all_detected_ids.get(sid, [])
        is_present = len(sources) > 0
        results.append(
            AttendanceResultRow(
                student_id=sid,
                name=student["name"],
                source=", ".join(sources) if is_present else "-",
                is_present=is_present,
                status="✅ Present" if is_present else "❌ Absent",
            )
        )
        logs.append(
            AttendanceLogDraft(
                student_id=sid,
                subject_id=subject_id,
                timestamp=current_timestamp,
                is_present=is_present,
            )
        )

    return AttendanceAnalysisResponse(
        subject_id=subject_id,
        mode="face",
        num_faces_detected=total_faces,
        results=results,
        logs=logs,
    )


@router.post("/analyze-voice", response_model=AttendanceAnalysisResponse)
async def analyze_voice_attendance(
    subject_id: int = Form(...),
    audio: UploadFile = File(...),
    user: dict = Depends(require_teacher),
):
    settings = get_settings()
    _verify_teacher_subject(subject_id, user["user_id"])

    audio_mime = _base_mime(audio.content_type)
    if audio_mime and audio_mime not in ALLOWED_AUDIO_TYPES:
        raise HTTPException(status_code=415, detail="Unsupported audio type. Please upload WAV, MP3, WEBM, OGG, or M4A.")
    audio_bytes = await audio.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Please record or upload classroom audio before analyzing.")
    if len(audio_bytes) > settings.max_audio_upload_mb * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail=f"Audio exceeds maximum size of {settings.max_audio_upload_mb} MB.",
        )

    if not is_voice_ml_available():
        raise HTTPException(
            status_code=503,
            detail="Voice recognition is temporarily disabled on the free 512 MB server tier. Please use FaceID photo attendance, or upgrade backend RAM to >= 2 GB.",
        )

    enrolled_students = get_enrolled_students_for_subject(subject_id, include_embeddings=True)
    if not enrolled_students:
        raise HTTPException(status_code=400, detail="No students are enrolled in this course yet.")

    candidates_dict = {
        int(s["student_id"]): s["voice_embedding"]
        for s in enrolled_students
        if s.get("voice_embedding")
    }
    if not candidates_dict:
        raise HTTPException(
            status_code=400,
            detail="No enrolled students have voice profiles registered yet.",
        )

    try:
        detected_scores = process_bulk_audio(audio_bytes, candidates_dict)
    except ImportError:
        raise HTTPException(
            status_code=503,
            detail="Voice recognition ML libraries are not installed on this server.",
        )

    current_timestamp = datetime.now().strftime("%Y-%m-%dT%H:%M:%S")
    results: List[AttendanceResultRow] = []
    logs: List[AttendanceLogDraft] = []

    for student in enrolled_students:
        sid = int(student["student_id"])
        score = float(detected_scores.get(sid, 0.0))
        is_present = score > 0
        results.append(
            AttendanceResultRow(
                student_id=sid,
                name=student["name"],
                source=f"{score:.2f}" if is_present else "-",
                is_present=is_present,
                status="✅ Present" if is_present else "❌ Absent",
            )
        )
        logs.append(
            AttendanceLogDraft(
                student_id=sid,
                subject_id=subject_id,
                timestamp=current_timestamp,
                is_present=is_present,
            )
        )

    return AttendanceAnalysisResponse(
        subject_id=subject_id,
        mode="voice",
        results=results,
        logs=logs,
    )


@router.post("/confirm")
def confirm_attendance(payload: ConfirmAttendanceRequest, user: dict = Depends(require_teacher)):
    _verify_teacher_subject(payload.subject_id, user["user_id"])
    if not payload.logs:
        raise HTTPException(status_code=400, detail="No attendance logs to save.")

    rows_to_insert = [
        {
            "student_id": log.student_id,
            "subject_id": payload.subject_id,
            "timestamp": log.timestamp,
            "is_present": bool(log.is_present),
        }
        for log in payload.logs
    ]
    create_attendance_logs(rows_to_insert)
    return {"message": f"Attendance saved for {len(rows_to_insert)} student(s).", "count": len(rows_to_insert)}
