from typing import List

from fastapi import APIRouter, Depends, HTTPException, status

from app.database import (
    delete_student_by_id,
    enroll_student_to_subject,
    get_student_attendance,
    get_student_subjects,
    get_subject_by_code,
    is_student_enrolled,
    unenroll_student_from_subject,
)
from app.pipelines.face_pipeline import train_classifier
from app.schemas import EnrollRequest, StudentSubjectCard
from app.security import require_student

router = APIRouter(prefix="/api/student", tags=["Student"])


@router.get("/subjects", response_model=List[StudentSubjectCard])
def list_student_subjects(user: dict = Depends(require_student)):
    student_id = user["user_id"]
    subjects_rows = get_student_subjects(student_id)
    logs = get_student_attendance(student_id)

    stats_map: dict[int, dict[str, int]] = {}
    for log in logs:
        sid = int(log["subject_id"])
        stats_map.setdefault(sid, {"total": 0, "attended": 0})
        stats_map[sid]["total"] += 1
        if log.get("is_present"):
            stats_map[sid]["attended"] += 1

    cards: List[StudentSubjectCard] = []
    for node in subjects_rows:
        sub = node.get("subjects")
        if not sub:
            continue
        sid = int(sub["subject_id"])
        stats = stats_map.get(sid, {"total": 0, "attended": 0})
        cards.append(
            StudentSubjectCard(
                subject_id=sid,
                subject_code=sub["subject_code"],
                name=sub["name"],
                section=sub["section"],
                total_classes=stats["total"],
                attended_classes=stats["attended"],
            )
        )
    return cards


@router.get("/subjects/lookup/{subject_code}")
def lookup_subject_for_enrollment(subject_code: str, user: dict = Depends(require_student)):
    student_id = user["user_id"]
    subject = get_subject_by_code(subject_code)
    if not subject:
        raise HTTPException(status_code=404, detail="Subject code not found!")
    already_enrolled = is_student_enrolled(student_id, int(subject["subject_id"]))
    return {
        "subject_id": subject["subject_id"],
        "subject_code": subject["subject_code"],
        "name": subject["name"],
        "section": subject["section"],
        "already_enrolled": already_enrolled,
    }


@router.post("/enroll", status_code=status.HTTP_201_CREATED)
def enroll_in_subject(payload: EnrollRequest, user: dict = Depends(require_student)):
    student_id = user["user_id"]
    subject = get_subject_by_code(payload.subject_code)
    if not subject:
        raise HTTPException(status_code=404, detail="Subject code not found! Please check the code and try again.")

    subject_id = int(subject["subject_id"])
    if is_student_enrolled(student_id, subject_id):
        raise HTTPException(status_code=409, detail="You are already enrolled in this subject.")

    enroll_student_to_subject(student_id, subject_id)
    return {
        "message": f"Successfully enrolled in {subject['name']}!",
        "subject": {
            "subject_id": subject_id,
            "subject_code": subject["subject_code"],
            "name": subject["name"],
            "section": subject["section"],
        },
    }


@router.delete("/subjects/{subject_id}/unenroll")
def unenroll_from_subject(subject_id: int, user: dict = Depends(require_student)):
    student_id = user["user_id"]
    if not is_student_enrolled(student_id, subject_id):
        raise HTTPException(status_code=404, detail="Enrollment record not found.")

    unenroll_student_from_subject(student_id, subject_id)
    return {"message": "Unenrolled successfully."}


@router.delete("/me")
def delete_my_biometric_profile(user: dict = Depends(require_student)):
    """Self-service deletion of student account, biometric embeddings, enrollments, and logs (via ON DELETE CASCADE)."""
    student_id = user["user_id"]
    deleted = delete_student_by_id(student_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    try:
        train_classifier()
    except Exception:
        pass
    return {"message": "Your profile and biometric data have been permanently deleted."}
