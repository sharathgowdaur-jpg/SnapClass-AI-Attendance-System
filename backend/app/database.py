from threading import Lock
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, status
from supabase import Client, create_client

from app.config import get_settings
from app.security import hash_password, verify_password

_client_lock = Lock()
_supabase_client: Optional[Client] = None


def get_supabase() -> Client:
    global _supabase_client
    settings = get_settings()
    if not settings.is_supabase_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase is not configured. Please set SUPABASE_URL and SUPABASE_KEY in backend/.env.",
        )
    if _supabase_client is None:
        with _client_lock:
            if _supabase_client is None:
                _supabase_client = create_client(settings.supabase_url, settings.supabase_key)
    return _supabase_client


def reset_supabase_client() -> None:
    global _supabase_client
    with _client_lock:
        _supabase_client = None


# -------------------- Teachers --------------------

def check_teacher_exists(username: str) -> bool:
    sb = get_supabase()
    res = sb.table("teachers").select("username").eq("username", username.strip()).execute()
    return bool(res.data)


def create_teacher(username: str, password: str, name: str) -> Optional[Dict[str, Any]]:
    sb = get_supabase()
    data = {
        "username": username.strip(),
        "password": hash_password(password),
        "name": name.strip(),
    }
    res = sb.table("teachers").insert(data).execute()
    return res.data[0] if res.data else None


def authenticate_teacher(username: str, password: str) -> Optional[Dict[str, Any]]:
    sb = get_supabase()
    res = sb.table("teachers").select("*").eq("username", username.strip()).execute()
    if res.data:
        teacher = res.data[0]
        if verify_password(password, teacher["password"]):
            return teacher
    return None


def get_teacher_by_id(teacher_id: int) -> Optional[Dict[str, Any]]:
    sb = get_supabase()
    res = sb.table("teachers").select("teacher_id, username, name").eq("teacher_id", teacher_id).execute()
    return res.data[0] if res.data else None


# -------------------- Students --------------------

def get_all_students() -> List[Dict[str, Any]]:
    sb = get_supabase()
    res = sb.table("students").select("*").execute()
    return res.data or []


def get_student_by_id(student_id: int) -> Optional[Dict[str, Any]]:
    sb = get_supabase()
    res = sb.table("students").select("*").eq("student_id", student_id).execute()
    return res.data[0] if res.data else None


def create_student(
    name: str,
    face_embedding: Optional[List[float]] = None,
    voice_embedding: Optional[List[float]] = None,
) -> Optional[Dict[str, Any]]:
    sb = get_supabase()
    data: Dict[str, Any] = {
        "name": name.strip(),
        "face_embedding": face_embedding,
        "voice_embedding": voice_embedding,
    }
    res = sb.table("students").insert(data).execute()
    return res.data[0] if res.data else None


def update_student_voice_embedding(student_id: int, voice_embedding: List[float]) -> Optional[Dict[str, Any]]:
    sb = get_supabase()
    res = (
        sb.table("students")
        .update({"voice_embedding": voice_embedding})
        .eq("student_id", student_id)
        .execute()
    )
    return res.data[0] if res.data else None


def delete_student_by_id(student_id: int) -> bool:
    sb = get_supabase()
    res = sb.table("students").delete().eq("student_id", student_id).execute()
    return bool(res.data)


# -------------------- Subjects --------------------

def create_subject(subject_code: str, name: str, section: str, teacher_id: int) -> Optional[Dict[str, Any]]:
    sb = get_supabase()
    data = {
        "subject_code": subject_code.strip(),
        "name": name.strip(),
        "section": section.strip(),
        "teacher_id": teacher_id,
    }
    res = sb.table("subjects").insert(data).execute()
    return res.data[0] if res.data else None


def get_subject_by_code(subject_code: str) -> Optional[Dict[str, Any]]:
    sb = get_supabase()
    code = subject_code.strip()
    res = sb.table("subjects").select("subject_id, subject_code, name, section, teacher_id").eq("subject_code", code).execute()
    return res.data[0] if res.data else None


def get_subject_by_id(subject_id: int) -> Optional[Dict[str, Any]]:
    sb = get_supabase()
    res = sb.table("subjects").select("subject_id, subject_code, name, section, teacher_id").eq("subject_id", subject_id).execute()
    return res.data[0] if res.data else None


def get_teacher_subjects(teacher_id: int) -> List[Dict[str, Any]]:
    sb = get_supabase()
    res = (
        sb.table("subjects")
        .select("*, subject_students(count), attendance_logs(timestamp)")
        .eq("teacher_id", teacher_id)
        .execute()
    )
    subjects = res.data or []
    cleaned: List[Dict[str, Any]] = []
    for sub in subjects:
        ss_raw = sub.get("subject_students")
        if isinstance(ss_raw, list) and ss_raw and isinstance(ss_raw[0], dict):
            total_students = int(ss_raw[0].get("count", 0))
        else:
            total_students = 0

        attendance_raw = sub.get("attendance_logs") or []
        unique_sessions = len({log["timestamp"] for log in attendance_raw if log.get("timestamp")})

        # Fixed typo from original Streamlit app ('subject_student' -> 'subject_students')
        cleaned.append(
            {
                "subject_id": sub["subject_id"],
                "subject_code": sub["subject_code"],
                "name": sub["name"],
                "section": sub["section"],
                "teacher_id": sub["teacher_id"],
                "total_students": total_students,
                "total_classes": unique_sessions,
            }
        )
    return cleaned


def is_student_enrolled(student_id: int, subject_id: int) -> bool:
    sb = get_supabase()
    res = (
        sb.table("subject_students")
        .select("student_id, subject_id")
        .eq("student_id", student_id)
        .eq("subject_id", subject_id)
        .execute()
    )
    return bool(res.data)


def enroll_student_to_subject(student_id: int, subject_id: int) -> List[Dict[str, Any]]:
    sb = get_supabase()
    res = (
        sb.table("subject_students")
        .insert({"student_id": student_id, "subject_id": subject_id})
        .execute()
    )
    return res.data or []


def unenroll_student_from_subject(student_id: int, subject_id: int) -> List[Dict[str, Any]]:
    sb = get_supabase()
    res = (
        sb.table("subject_students")
        .delete()
        .eq("student_id", student_id)
        .eq("subject_id", subject_id)
        .execute()
    )
    return res.data or []


def get_enrolled_students_for_subject(subject_id: int, include_embeddings: bool = False) -> List[Dict[str, Any]]:
    sb = get_supabase()
    res = (
        sb.table("subject_students")
        .select("*, students(*)")
        .eq("subject_id", subject_id)
        .execute()
    )
    rows = res.data or []
    students: List[Dict[str, Any]] = []
    for row in rows:
        student = row.get("students")
        if not student:
            continue
        if include_embeddings:
            students.append(student)
        else:
            students.append(
                {
                    "student_id": student["student_id"],
                    "name": student["name"],
                    "has_face_embedding": bool(student.get("face_embedding")),
                    "has_voice_embedding": bool(student.get("voice_embedding")),
                }
            )
    return students


def get_student_subjects(student_id: int) -> List[Dict[str, Any]]:
    sb = get_supabase()
    res = (
        sb.table("subject_students")
        .select("*, subjects(*)")
        .eq("student_id", student_id)
        .execute()
    )
    return res.data or []


# -------------------- Attendance --------------------

def get_student_attendance(student_id: int) -> List[Dict[str, Any]]:
    sb = get_supabase()
    res = (
        sb.table("attendance_logs")
        .select("*, subjects(*)")
        .eq("student_id", student_id)
        .execute()
    )
    return res.data or []


def create_attendance_logs(logs: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    sb = get_supabase()
    res = sb.table("attendance_logs").insert(logs).execute()
    return res.data or []


def get_attendance_for_teacher(teacher_id: int) -> List[Dict[str, Any]]:
    sb = get_supabase()
    res = (
        sb.table("attendance_logs")
        .select("*, subjects!inner(*)")
        .eq("subjects.teacher_id", teacher_id)
        .execute()
    )
    return res.data or []
