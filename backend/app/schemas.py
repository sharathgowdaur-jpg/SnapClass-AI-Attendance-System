from typing import List, Literal, Optional
from pydantic import BaseModel, Field


# -------------------- Auth Schemas --------------------

class TeacherLoginRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=100)
    password: str = Field(..., min_length=1, max_length=200)


class TeacherRegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=60)
    name: str = Field(..., min_length=2, max_length=120)
    password: str = Field(..., min_length=6, max_length=200)
    password_confirm: str = Field(..., min_length=6, max_length=200)


class TeacherPublic(BaseModel):
    teacher_id: int
    username: str
    name: str


class StudentPublic(BaseModel):
    student_id: int
    name: str
    has_face_embedding: bool = False
    has_voice_embedding: bool = False


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: Literal["teacher", "student"]
    user: dict


class FaceLoginResponse(BaseModel):
    status: Literal["authenticated", "not_recognized", "no_face", "multiple_faces"]
    message: str
    access_token: Optional[str] = None
    token_type: str = "bearer"
    student: Optional[StudentPublic] = None


# -------------------- Subject Schemas --------------------

class CreateSubjectRequest(BaseModel):
    subject_code: str = Field(..., min_length=2, max_length=40)
    name: str = Field(..., min_length=2, max_length=150)
    section: str = Field(..., min_length=1, max_length=40)


class SubjectSummary(BaseModel):
    subject_id: int
    subject_code: str
    name: str
    section: str
    teacher_id: int
    total_students: int = 0
    total_classes: int = 0


class StudentSubjectCard(BaseModel):
    subject_id: int
    subject_code: str
    name: str
    section: str
    total_classes: int = 0
    attended_classes: int = 0


class EnrollRequest(BaseModel):
    subject_code: str = Field(..., min_length=1, max_length=40)


class ShareSubjectResponse(BaseModel):
    subject_name: str
    subject_code: str
    join_url: str
    qr_code_data_url: str


# -------------------- Attendance Schemas --------------------

class AttendanceResultRow(BaseModel):
    student_id: int
    name: str
    source: str
    is_present: bool
    status: str


class AttendanceLogDraft(BaseModel):
    student_id: int
    subject_id: int
    timestamp: str
    is_present: bool


class AttendanceAnalysisResponse(BaseModel):
    subject_id: int
    mode: Literal["face", "voice"]
    num_faces_detected: Optional[int] = None
    results: List[AttendanceResultRow]
    logs: List[AttendanceLogDraft]


class ConfirmAttendanceRequest(BaseModel):
    subject_id: int
    logs: List[AttendanceLogDraft]


class AttendanceRecordSummary(BaseModel):
    ts_group: str
    time: str
    subject: str
    subject_code: str
    present_count: int
    total_count: int
    attendance_stats: str
