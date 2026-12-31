from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status

from app.config import get_settings
from app.rate_limit import check_rate_limit
from app.database import (
    authenticate_teacher,
    check_teacher_exists,
    create_student,
    create_teacher,
    get_student_by_id,
    get_teacher_by_id,
)
from app.pipelines.face_pipeline import (
    decode_image_bytes,
    get_face_embeddings,
    predict_attendance,
    train_classifier,
)
from app.pipelines.voice_pipeline import get_voice_embedding
from app.schemas import (
    AuthResponse,
    FaceLoginResponse,
    StudentPublic,
    TeacherLoginRequest,
    TeacherRegisterRequest,
)
from app.security import (
    create_access_token,
    get_current_user,
    sanitize_student,
    sanitize_teacher,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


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


def _validate_image_upload(photo: UploadFile, data: bytes) -> None:
    mime = _base_mime(photo.content_type)
    if mime and mime not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=415, detail="Unsupported image type. Please upload JPG, PNG, or WEBP.")
    _validate_image_size(data)


def _validate_image_size(data: bytes) -> None:
    max_bytes = get_settings().max_image_upload_mb * 1024 * 1024
    if not data:
        raise HTTPException(status_code=400, detail="Image file is empty.")
    if len(data) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"Image exceeds maximum size of {get_settings().max_image_upload_mb} MB.",
        )


def _validate_audio_size(data: bytes) -> None:
    max_bytes = get_settings().max_audio_upload_mb * 1024 * 1024
    if len(data) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"Audio exceeds maximum size of {get_settings().max_audio_upload_mb} MB.",
        )


@router.get("/me")
def get_me(user: dict = Depends(get_current_user)):
    if user["role"] == "teacher":
        teacher = get_teacher_by_id(user["user_id"])
        if not teacher:
            raise HTTPException(status_code=404, detail="Teacher account not found.")
        return {"role": "teacher", "user": sanitize_teacher(teacher)}

    student = get_student_by_id(user["user_id"])
    if not student:
        raise HTTPException(status_code=404, detail="Student account not found.")
    return {"role": "student", "user": sanitize_student(student)}


@router.post("/teacher/register", status_code=status.HTTP_201_CREATED)
def register_teacher(payload: TeacherRegisterRequest, request: Request):
    check_rate_limit(request, "teacher_register", max_requests=10, window_seconds=60)
    if payload.password != payload.password_confirm:
        raise HTTPException(status_code=400, detail="Passwords do not match.")
    if check_teacher_exists(payload.username):
        raise HTTPException(status_code=409, detail="Username is already taken.")

    teacher = create_teacher(payload.username, payload.password, payload.name)
    if not teacher:
        raise HTTPException(status_code=500, detail="Could not create teacher account.")

    return {
        "message": "Successfully created! Please login now.",
        "teacher": sanitize_teacher(teacher),
    }


@router.post("/teacher/login", response_model=AuthResponse)
def login_teacher(payload: TeacherLoginRequest, request: Request):
    check_rate_limit(request, "teacher_login", max_requests=15, window_seconds=60)
    teacher = authenticate_teacher(payload.username, payload.password)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password.",
        )

    token = create_access_token(
        subject_id=teacher["teacher_id"],
        role="teacher",
        name=teacher["name"],
        username=teacher["username"],
    )
    return AuthResponse(
        access_token=token,
        role="teacher",
        user=sanitize_teacher(teacher),
    )


@router.post("/student/face-login", response_model=FaceLoginResponse)
async def student_face_login(request: Request, photo: UploadFile = File(...)):
    check_rate_limit(request, "student_face_login", max_requests=20, window_seconds=60)
    image_bytes = await photo.read()
    _validate_image_upload(photo, image_bytes)

    try:
        img_np = decode_image_bytes(image_bytes)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid image format. Please capture a valid photo.")

    try:
        detected, _all_ids, num_faces = predict_attendance(img_np)
    except ImportError:
        raise HTTPException(
            status_code=503,
            detail="Face recognition ML libraries are not installed on this server.",
        )

    if num_faces == 0:
        return FaceLoginResponse(status="no_face", message="Face not found! Please center your face and try again.")
    if num_faces > 1:
        return FaceLoginResponse(
            status="multiple_faces",
            message="Multiple faces detected! Please ensure only you are in the frame.",
        )

    if detected:
        student_id = int(next(iter(detected.keys())))
        student = get_student_by_id(student_id)
        if student:
            token = create_access_token(
                subject_id=student["student_id"],
                role="student",
                name=student["name"],
            )
            return FaceLoginResponse(
                status="authenticated",
                message=f"Welcome back, {student['name']}!",
                access_token=token,
                student=StudentPublic(**sanitize_student(student)),
            )

    return FaceLoginResponse(
        status="not_recognized",
        message="Face not recognized! You can register a new student profile below.",
    )


@router.post("/student/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def student_register(
    request: Request,
    name: str = Form(..., min_length=2, max_length=120),
    biometric_consent: bool = Form(False),
    photo: UploadFile = File(...),
    audio: UploadFile | None = File(None),
):
    check_rate_limit(request, "student_register", max_requests=10, window_seconds=60)
    if not biometric_consent:
        raise HTTPException(
            status_code=400,
            detail="Please confirm consent to store your facial (and optional voice) biometric embeddings for attendance.",
        )

    image_bytes = await photo.read()
    _validate_image_upload(photo, image_bytes)

    try:
        img_np = decode_image_bytes(image_bytes)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid image format.")

    try:
        encodings = get_face_embeddings(img_np)
    except ImportError:
        raise HTTPException(
            status_code=503,
            detail="Face recognition ML libraries are not installed on this server.",
        )

    if not encodings:
        raise HTTPException(status_code=400, detail="Could not capture facial features for registration. Please retake the photo.")
    if len(encodings) > 1:
        raise HTTPException(status_code=400, detail="Multiple faces detected. Please retake the photo with only your face visible.")

    face_emb = encodings[0].tolist()
    voice_emb = None
    if audio is not None:
        audio_mime = _base_mime(audio.content_type)
        if audio_mime and audio_mime not in ALLOWED_AUDIO_TYPES:
            raise HTTPException(status_code=415, detail="Unsupported audio type. Please upload WAV, MP3, WEBM, OGG, or M4A.")
        audio_bytes = await audio.read()
        if audio_bytes:
            _validate_audio_size(audio_bytes)
            voice_emb = get_voice_embedding(audio_bytes)

    student = create_student(name=name.strip(), face_embedding=face_emb, voice_embedding=voice_emb)
    if not student:
        raise HTTPException(status_code=500, detail="Could not create student profile.")

    # Retrain classifier so new student can log in immediately
    train_classifier()

    token = create_access_token(
        subject_id=student["student_id"],
        role="student",
        name=student["name"],
    )
    return AuthResponse(
        access_token=token,
        role="student",
        user=sanitize_student(student),
    )
