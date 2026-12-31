import sys
from pathlib import Path
from unittest.mock import patch

import numpy as np
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.main import app
from app.security import create_access_token, hash_password, verify_password

client = TestClient(app)


def test_root_endpoint():
    res = client.get("/")
    assert res.status_code == 200
    body = res.json()
    assert body["service"] == "SnapClass API"
    assert body["docs"] == "/docs"


def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert "supabase_configured" in body
    assert "face_ml_available" in body
    assert "voice_ml_available" in body


def test_password_hashing():
    hashed = hash_password("SecurePass123!")
    assert hashed != "SecurePass123!"
    assert verify_password("SecurePass123!", hashed) is True
    assert verify_password("WrongPass!", hashed) is False


def test_protected_routes_require_auth():
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/teacher/subjects").status_code == 401
    assert client.get("/api/student/subjects").status_code == 401
    assert client.get("/api/teacher/attendance/records").status_code == 401


def test_role_based_access_control():
    student_token = create_access_token(subject_id=10, role="student", name="Alice")
    teacher_token = create_access_token(subject_id=20, role="teacher", name="Prof. Roy", username="ananyaroy")

    # Student cannot access teacher endpoints
    r1 = client.get("/api/teacher/subjects", headers={"Authorization": f"Bearer {student_token}"})
    assert r1.status_code == 403

    # Teacher cannot access student endpoints
    r2 = client.get("/api/student/subjects", headers={"Authorization": f"Bearer {teacher_token}"})
    assert r2.status_code == 403


def test_teacher_register_validation():
    res = client.post(
        "/api/auth/teacher/register",
        json={
            "username": "newprof",
            "name": "New Prof",
            "password": "password123",
            "password_confirm": "different123",
        },
    )
    assert res.status_code == 400
    assert "match" in res.json()["detail"].lower()


def test_teacher_login_and_subjects_mocked():
    fake_teacher = {
        "teacher_id": 1,
        "username": "ananyaroy",
        "name": "Ananya Roy",
        "password": hash_password("secret123"),
    }
    fake_subjects = [
        {
            "subject_id": 101,
            "subject_code": "CS101",
            "name": "Intro to CS",
            "section": "A",
            "teacher_id": 1,
            "total_students": 25,
            "total_classes": 4,
        },
        {
            "subject_id": 102,
            "subject_code": "CS102",
            "name": "Data Structures",
            "section": "B",
            "teacher_id": 1,
            "total_students": 30,
            "total_classes": 6,
        },
    ]

    with patch("app.routers.auth.authenticate_teacher", return_value=fake_teacher):
        login_res = client.post(
            "/api/auth/teacher/login",
            json={"username": "ananyaroy", "password": "secret123"},
        )
    assert login_res.status_code == 200
    data = login_res.json()
    assert data["role"] == "teacher"
    assert "password" not in data["user"]
    token = data["access_token"]

    with patch("app.routers.teacher.get_teacher_subjects", return_value=fake_subjects):
        subj_res = client.get("/api/teacher/subjects", headers={"Authorization": f"Bearer {token}"})
    assert subj_res.status_code == 200
    assert len(subj_res.json()) == 2  # Verifies multi-subject bug fix


def test_share_subject_qr_generation_mocked():
    token = create_access_token(subject_id=1, role="teacher", name="Ananya Roy", username="ananyaroy")
    fake_sub = {
        "subject_id": 101,
        "subject_code": "CS101",
        "name": "Intro to CS",
        "section": "A",
        "teacher_id": 1,
    }
    with patch("app.routers.teacher.get_subject_by_id", return_value=fake_sub):
        res = client.get("/api/teacher/subjects/101/share", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    body = res.json()
    assert "join-code=CS101" in body["join_url"]
    assert body["qr_code_data_url"].startswith("data:image/png;base64,")


def test_student_register_requires_biometric_consent():
    res = client.post(
        "/api/auth/student/register",
        data={"name": "Hamza Rizvi", "biometric_consent": "false"},
        files={"photo": ("face.jpg", b"fake-image-bytes", "image/jpeg")},
    )
    assert res.status_code == 400
    assert "consent" in res.json()["detail"].lower()


def test_student_enrollment_and_lookup_mocked():
    token = create_access_token(subject_id=7, role="student", name="Hamza Rizvi")
    fake_sub = {
        "subject_id": 101,
        "subject_code": "CS101",
        "name": "Intro to CS",
        "section": "A",
        "teacher_id": 1,
    }
    with patch("app.routers.student.get_subject_by_code", return_value=fake_sub), \
         patch("app.routers.student.is_student_enrolled", return_value=False):
        lookup = client.get(
            "/api/student/subjects/lookup/CS101",
            headers={"Authorization": f"Bearer {token}"},
        )
    assert lookup.status_code == 200
    assert lookup.json()["already_enrolled"] is False

    with patch("app.routers.student.get_subject_by_code", return_value=None):
        missing = client.post(
            "/api/student/enroll",
            json={"subject_code": "NOPE999"},
            headers={"Authorization": f"Bearer {token}"},
        )
    assert missing.status_code == 404


def test_voice_attendance_rejects_empty_audio_mocked():
    token = create_access_token(subject_id=1, role="teacher", name="Ananya Roy", username="ananyaroy")
    fake_sub = {"subject_id": 101, "subject_code": "CS101", "name": "Intro", "section": "A", "teacher_id": 1}
    with patch("app.routers.attendance.get_subject_by_id", return_value=fake_sub):
        res = client.post(
            "/api/attendance/analyze-voice",
            data={"subject_id": "101"},
            files={"audio": ("empty.wav", b"", "audio/wav")},
            headers={"Authorization": f"Bearer {token}"},
        )
    assert res.status_code == 400


def test_speaker_identification_logic():
    from app.pipelines.voice_pipeline import identify_speaker

    v1 = np.array([1.0, 0.0, 0.0])
    v2 = np.array([0.0, 1.0, 0.0])
    candidates = {1: v1.tolist(), 2: v2.tolist()}

    sid, score = identify_speaker(np.array([0.95, 0.05, 0.0]), candidates, threshold=0.65)
    assert sid == 1
    assert score >= 0.65

    sid_none, _ = identify_speaker(np.array([0.0, 0.0, 1.0]), candidates, threshold=0.65)
    assert sid_none is None


def test_security_headers_present():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"
    assert res.headers.get("referrer-policy") == "strict-origin-when-cross-origin"


def test_invalid_upload_mime_rejected():
    res = client.post(
        "/api/auth/student/face-login",
        files={"photo": ("script.html", b"<script>alert(1)</script>", "text/html")},
    )
    assert res.status_code == 415


def test_rate_limiter_triggers_429():
    from app.rate_limit import reset_rate_limits
    reset_rate_limits()
    for _ in range(15):
        client.post(
            "/api/auth/teacher/login",
            json={"username": "", "password": ""},
        )
    # 16th call triggers 429 on valid schema
    with patch("app.routers.auth.authenticate_teacher", return_value=None):
        for _ in range(15):
            r = client.post(
                "/api/auth/teacher/login",
                json={"username": "nobody", "password": "wrong"},
            )
            if r.status_code == 429:
                break
        else:
            r = client.post(
                "/api/auth/teacher/login",
                json={"username": "nobody", "password": "wrong"},
            )
    assert r.status_code == 429
    reset_rate_limits()


def test_student_self_delete_biometric_profile():
    token = create_access_token(subject_id=42, role="student", name="Test Student")
    with patch("app.routers.student.delete_student_by_id", return_value=True), \
         patch("app.routers.student.train_classifier", return_value=False):
        res = client.delete("/api/student/me", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    assert "deleted" in res.json()["message"].lower()


def test_audio_mime_with_codecs_parameter_allowed():
    token = create_access_token(subject_id=1, role="teacher", name="Prof", username="prof")
    fake_sub = {"subject_id": 101, "subject_code": "CS101", "name": "Intro", "section": "A", "teacher_id": 1}
    with patch("app.routers.attendance.get_subject_by_id", return_value=fake_sub):
        res = client.post(
            "/api/attendance/analyze-voice",
            data={"subject_id": "101"},
            files={"audio": ("clip.webm", b"", "audio/webm;codecs=opus")},
            headers={"Authorization": f"Bearer {token}"},
        )
    # Passes MIME check (415) and hits empty-audio check (400)
    assert res.status_code == 400

