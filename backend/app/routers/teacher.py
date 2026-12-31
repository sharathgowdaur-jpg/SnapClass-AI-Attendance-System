import base64
import io
from datetime import datetime
from typing import List

import segno
from fastapi import APIRouter, Depends, HTTPException, status

from app.config import get_settings
from app.database import (
    create_subject,
    get_attendance_for_teacher,
    get_enrolled_students_for_subject,
    get_subject_by_code,
    get_subject_by_id,
    get_teacher_subjects,
)
from app.schemas import (
    AttendanceRecordSummary,
    CreateSubjectRequest,
    ShareSubjectResponse,
    SubjectSummary,
)
from app.security import require_teacher

router = APIRouter(prefix="/api/teacher", tags=["Teacher"])


@router.get("/subjects", response_model=List[SubjectSummary])
def list_teacher_subjects(user: dict = Depends(require_teacher)):
    return get_teacher_subjects(user["user_id"])


@router.post("/subjects", response_model=SubjectSummary, status_code=status.HTTP_201_CREATED)
def add_subject(payload: CreateSubjectRequest, user: dict = Depends(require_teacher)):
    existing = get_subject_by_code(payload.subject_code)
    if existing:
        raise HTTPException(status_code=409, detail="A subject with this code already exists.")

    created = create_subject(
        subject_code=payload.subject_code,
        name=payload.name,
        section=payload.section,
        teacher_id=user["user_id"],
    )
    if not created:
        raise HTTPException(status_code=500, detail="Could not create subject.")

    return SubjectSummary(
        subject_id=created["subject_id"],
        subject_code=created["subject_code"],
        name=created["name"],
        section=created["section"],
        teacher_id=created["teacher_id"],
        total_students=0,
        total_classes=0,
    )


@router.get("/subjects/{subject_id}/share", response_model=ShareSubjectResponse)
def share_subject(subject_id: int, user: dict = Depends(require_teacher)):
    subject = get_subject_by_id(subject_id)
    if not subject or int(subject["teacher_id"]) != user["user_id"]:
        raise HTTPException(status_code=404, detail="Subject not found.")

    frontend_url = get_settings().frontend_url.rstrip("/")
    join_url = f"{frontend_url}/app/student?join-code={subject['subject_code']}"

    qr = segno.make(join_url)
    out = io.BytesIO()
    qr.save(out, kind="png", scale=10, border=1)
    b64 = base64.b64encode(out.getvalue()).decode("ascii")

    return ShareSubjectResponse(
        subject_name=subject["name"],
        subject_code=subject["subject_code"],
        join_url=join_url,
        qr_code_data_url=f"data:image/png;base64,{b64}",
    )


@router.get("/subjects/{subject_id}/students")
def list_subject_students(subject_id: int, user: dict = Depends(require_teacher)):
    subject = get_subject_by_id(subject_id)
    if not subject or int(subject["teacher_id"]) != user["user_id"]:
        raise HTTPException(status_code=404, detail="Subject not found.")
    return get_enrolled_students_for_subject(subject_id, include_embeddings=False)


@router.get("/attendance/records", response_model=List[AttendanceRecordSummary])
def list_attendance_records(user: dict = Depends(require_teacher)):
    records = get_attendance_for_teacher(user["user_id"])
    if not records:
        return []

    grouped: dict[tuple, dict] = {}
    for r in records:
        ts = r.get("timestamp") or ""
        ts_group = ts.split(".")[0] if ts else "unknown"
        subject = r.get("subjects") or {}
        sub_name = subject.get("name", "Unknown")
        sub_code = subject.get("subject_code", "-")

        if ts:
            try:
                formatted_time = datetime.fromisoformat(ts.replace("Z", "")).strftime("%Y-%m-%d %I:%M %p")
            except ValueError:
                formatted_time = ts
        else:
            formatted_time = "N/A"

        key = (ts_group, formatted_time, sub_name, sub_code)
        if key not in grouped:
            grouped[key] = {"present": 0, "total": 0}
        grouped[key]["total"] += 1
        if r.get("is_present"):
            grouped[key]["present"] += 1

    summaries: List[AttendanceRecordSummary] = []
    for (ts_group, formatted_time, sub_name, sub_code), counts in grouped.items():
        summaries.append(
            AttendanceRecordSummary(
                ts_group=ts_group,
                time=formatted_time,
                subject=sub_name,
                subject_code=sub_code,
                present_count=counts["present"],
                total_count=counts["total"],
                attendance_stats=f"✅ {counts['present']} / {counts['total']} Students",
            )
        )

    summaries.sort(key=lambda s: s.ts_group, reverse=True)
    return summaries
