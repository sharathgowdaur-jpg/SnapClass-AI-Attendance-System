<div align="center">

<img src="frontend/public/assets/img/app_logo.png" alt="SnapClass Logo" width="96" />

# SnapClass

### AI-Powered Attendance System using FaceID & VoiceID Biometrics

[![Angular](https://img.shields.io/badge/Frontend-Angular%2021-DD0031?logo=angular&logoColor=white)](https://angular.dev)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Supabase](https://img.shields.io/badge/Database-Supabase%20PostgreSQL-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)](https://python.org)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](#license--attribution)

*An integrated, responsive full-stack web application migrating the original Flask + Streamlit SnapClass experience into a modern Angular + FastAPI + Supabase architecture.*

### Live Links
- **Frontend (Vercel):** [https://snapclass-brown.vercel.app](https://snapclass-brown.vercel.app)
- **Backend API (Render):** [https://snapclass-api-3oiq.onrender.com](https://snapclass-api-3oiq.onrender.com) ([Health Check](https://snapclass-api-3oiq.onrender.com/api/health) · [Swagger Docs](https://snapclass-api-3oiq.onrender.com/docs))

</div>

---

## Problem Statement

Manual roll calls in classrooms are slow, error-prone, and interrupt teaching time. **SnapClass** streamlines attendance by letting teachers capture classroom photos or a short sequential audio clip while students enroll in seconds via QR codes or join links.

---

## Key Features

- **Unified Landing Page & App (`/`, `/app`):** Smooth scroll-reveal animations, responsive mobile navigation, and direct routing into the Student and Teacher portals.
- **FaceID Attendance (`dlib` + Linear `SVC`):** Extracts 128-dimensional facial descriptors and matches students against stored embeddings using Euclidean distance (`threshold = 0.6`).
- **VoiceID Attendance (`librosa` + `resemblyzer`):** Splits sequential classroom audio on silence (`16 kHz`, `top_db = 30`, min `0.5s` segments) and matches speaker embeddings via dot-product similarity (`threshold = 0.65`).
- **QR-Driven Enrollment (`segno`):** Teachers generate shareable join links and QR codes (`/app/student?join-code=...`) that auto-prompt students for quick enrollment after login.
- **Security & Privacy First:** JWT (`HS256`) authentication, `bcrypt` password hashing, role-based access control (`teacher` / `student`), teacher subject-ownership verification, explicit student biometric consent, self-service biometric deletion (`DELETE /api/student/me`), upload MIME/size limits, security headers, and sliding-window rate limiting.
- **Responsive Design:** Adapts cleanly across mobile phones, tablets, laptops, and desktops with camera/microphone HTTPS checks and file-upload fallbacks.

---

## Screenshots & Demo Previews

> **Note:** Images below are illustrative product/demo previews bundled in `frontend/public/assets/img/demo/`.

| Landing Page | Student FaceID Login |
| :---: | :---: |
| ![Landing Page](frontend/public/assets/img/demo/snap-landing.png) | ![Student FaceID Login](frontend/public/assets/img/demo/snap-student-flow-1-login.jpg) |

| Teacher Dashboard | FaceID Photo Attendance |
| :---: | :---: |
| ![Teacher Dashboard](frontend/public/assets/img/demo/snap-teacher-flow-2-dashboard.png) | ![Photo Attendance](frontend/public/assets/img/demo/snap-teacher-flow-5.2-photo-attendance.png) |

| Voice Attendance | QR Code Sharing |
| :---: | :---: |
| ![Voice Attendance](frontend/public/assets/img/demo/snap-teacher-flow-5.1-voice-attendance.png) | ![Share QR Code](frontend/public/assets/img/demo/snap-teacher-flow-4-share-qr-or-link.png) |

---

## System Architecture

```mermaid
flowchart LR
    U["Student / Teacher Browser<br/>(Desktop & Mobile)"] --> FE["Angular Frontend<br/>(Vercel Static SPA)"]
    FE -->|HTTPS + JWT Bearer| API["FastAPI ML Backend<br/>(Render Docker Web Service)"]
    API --> FACE["Face Pipeline<br/>(dlib + scikit-learn SVC)"]
    API --> VOICE["Voice Pipeline<br/>(librosa + resemblyzer)"]
    API --> QR["QR Generator<br/>(segno)"]
    API -->|sb_secret / service_role| DB[("Supabase PostgreSQL<br/>(RLS Enabled, Default-Deny)")]
```

### Recognition Pipelines

1. **Face Recognition (`backend/app/pipelines/face_pipeline.py`):**
   - Decodes uploaded image bytes (EXIF orientation aware) into RGB numpy arrays.
   - Detects faces with `dlib.get_frontal_face_detector()`.
   - Aligns landmarks with the 68-point shape predictor (`face_recognition_models`) and computes a 128-d descriptor.
   - Predicts identity using a linear `SVC` classifier (when ≥ 2 students are registered) and verifies Euclidean distance ≤ `0.6`.
2. **Voice Recognition (`backend/app/pipelines/voice_pipeline.py`):**
   - Loads audio at `16 kHz` with `librosa` and splits speaking segments using `librosa.effects.split(..., top_db=30)`.
   - Filters segments shorter than `0.5s`, preprocesses with `resemblyzer.preprocess_wav`, and extracts speaker embeddings with `VoiceEncoder`.
   - Matches each segment against enrolled students' stored voice embeddings via dot product ≥ `0.65`.

---

## Workflows

| Student Workflow | Teacher Workflow |
| --- | --- |
| 1. Open `/app/student` (or scan class QR `?join-code=...`). | 1. Register / login at `/app/teacher`. |
| 2. Sign in using FaceID (or register with face + optional voice + consent). | 2. Create subjects and share QR code / join link. |
| 3. View enrolled subjects and attendance counts (`Total` / `Attended`). | 3. Select a subject, add classroom photos (camera/upload) or record audio. |
| 4. Enroll via code / QR link or unenroll anytime. | 4. Review AI analysis table and click **Confirm & Save**. |
| 5. Delete profile & biometrics via `DELETE /api/student/me`. | 5. Track session summaries in **Attendance Records**. |

---

## Database Architecture (Supabase PostgreSQL)

Schema script: [`backend/supabase_schema.sql`](backend/supabase_schema.sql) (idempotent; enables RLS with default-deny for `anon`/`authenticated`).

```mermaid
erDiagram
    TEACHERS ||--o{ SUBJECTS : teaches
    STUDENTS ||--o{ SUBJECT_STUDENTS : enrolls
    SUBJECTS ||--o{ SUBJECT_STUDENTS : contains
    STUDENTS ||--o{ ATTENDANCE_LOGS : has
    SUBJECTS ||--o{ ATTENDANCE_LOGS : records

    TEACHERS {
        bigint teacher_id PK
        text username UK
        text password
        text name
    }
    STUDENTS {
        bigint student_id PK
        text name
        double_array face_embedding
        double_array voice_embedding
    }
    SUBJECTS {
        bigint subject_id PK
        text subject_code UK
        text name
        text section
        bigint teacher_id FK
    }
    SUBJECT_STUDENTS {
        bigint id PK
        bigint student_id FK
        bigint subject_id FK
    }
    ATTENDANCE_LOGS {
        bigint id PK
        bigint student_id FK
        bigint subject_id FK
        text timestamp
        boolean is_present
    }
```

---

## Project Structure

```text
Smart_attendance system/
├── backend/                     # FastAPI API + ML pipelines
│   ├── app/
│   │   ├── main.py              # App entrypoint, CORS, security headers, error handlers
│   │   ├── config.py            # Environment settings (pydantic-settings)
│   │   ├── security.py          # bcrypt, JWT, RBAC guards, response sanitization
│   │   ├── rate_limit.py        # Sliding-window rate limiter
│   │   ├── database.py          # Supabase client & queries
│   │   ├── schemas.py           # Pydantic schemas
│   │   ├── pipelines/           # face_pipeline.py, voice_pipeline.py
│   │   └── routers/             # auth.py, student.py, teacher.py, attendance.py
│   ├── tests/test_api.py        # Automated pytest suite
│   ├── supabase_schema.sql      # Complete idempotent Supabase PostgreSQL schema
│   ├── Dockerfile               # Docker image for Hugging Face Spaces (port 7860)
│   ├── requirements.txt
│   └── .env.example
├── frontend/                    # Angular SPA
│   ├── public/assets/           # Images, demo previews, local font (chison.ttf)
│   ├── src/app/
│   │   ├── core/                # ApiService, AuthService, ToastService, models
│   │   ├── pages/               # landing, portal-home, student, teacher
│   │   └── shared/              # CameraCapture, AudioRecorder, SubjectCard, ToastHost
│   ├── src/environments/        # environment.ts / environment.prod.ts
│   └── vercel.json              # SPA rewrites & security headers
├── legacy/                      # Read-only extracted backup of original Flask + Streamlit apps
├── FINAL_AUDIT_REPORT.md        # Security, privacy, test & readiness report
└── README.md
```

---

## Local Setup & Installation

### Prerequisites
- **Node.js** 20+ & **npm** 10+
- **Python** 3.11+ (3.11 recommended for Docker parity with `dlib` / `resemblyzer`)
- **Supabase** project (free tier works)
- `cmake` / C++ build tools & `libsndfile` / `ffmpeg` (only if building `dlib` / `librosa` from source locally)

### 1. Supabase Database Setup
1. Create or open your project in [Supabase Dashboard](https://supabase.com/dashboard).
2. Go to **SQL Editor → New Query**.
3. Copy and run the entire contents of [`backend/supabase_schema.sql`](backend/supabase_schema.sql).

### 2. Backend Setup (FastAPI)
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` with your real values (never commit `.env`):

```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_KEY=your-supabase-secret-or-service-role-key
JWT_SECRET_KEY=replace-with-output-of-secrets-token-urlsafe-48
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=720
FRONTEND_URL=http://localhost:4200
CORS_ORIGINS=http://localhost:4200,http://127.0.0.1:4200
```

Generate a strong `JWT_SECRET_KEY`:
```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Start the FastAPI backend:
```bash
uvicorn app.main:app --reload --port 8000
```
- Health Check: `http://127.0.0.1:8000/api/health`
- Interactive Swagger Docs: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup (Angular)
```bash
cd frontend
npm install
npm start
```
Open `http://localhost:4200`.

### 4. Running Tests & Production Build
```bash
# Backend unit & security tests
cd backend
python -m pytest -v

# Frontend production build
cd frontend
npm run build
```

---

## Deployment Architecture

Because `torch` (pulled by `resemblyzer`), `dlib-bin`, `face_recognition_models`, and `librosa` exceed Vercel's **250 MB unzipped serverless Python limit**, the recommended free deployment splits frontend and backend:

1. **Backend — Render (Free Web Service via Docker, [`render.yaml`](render.yaml)):**
   - Connect your GitHub repo in [Render Dashboard](https://dashboard.render.com) → **New → Blueprint** (or **New → Web Service**, Root Directory: `backend`, Runtime: `Docker`).
   - Set environment variables: `SUPABASE_URL`, `SUPABASE_KEY`, `JWT_SECRET_KEY`, `FRONTEND_URL`, and `CORS_ORIGINS`.
   - Health check path: `/api/health`.
   - *(Note: Render Free tier has `512 MB RAM` and sleeps after 15 min idle. If `torch` + `dlib` hits memory limits during voice inference, upgrade to a higher-RAM plan or deploy the same `Dockerfile` to Google Cloud Run.)*
2. **Frontend — Vercel (Static Angular SPA):**
   - Set `apiBaseUrl` in `frontend/src/environments/environment.prod.ts` to your deployed Space URL.
   - Root directory: `frontend`, build command: `npm run build`, output directory: `dist/frontend/browser` (`vercel.json` handles SPA rewrites and security headers).

---

## API Reference

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server health, Supabase config & ML availability |
| `POST` | `/api/auth/teacher/register` | Public (rate-limited) | Register a teacher account |
| `POST` | `/api/auth/teacher/login` | Public (rate-limited) | Authenticate teacher & issue JWT |
| `POST` | `/api/auth/student/face-login` | Public (rate-limited) | Authenticate student via FaceID |
| `POST` | `/api/auth/student/register` | Public (rate-limited) | Register student (requires `biometric_consent=true`) |
| `GET` | `/api/auth/me` | JWT | Return sanitized profile of current user |
| `GET` | `/api/teacher/subjects` | Teacher JWT | List teacher's subjects with student & class counts |
| `POST` | `/api/teacher/subjects` | Teacher JWT | Create a new subject |
| `GET` | `/api/teacher/subjects/{id}/share` | Teacher JWT | Generate join URL & base64 PNG QR code |
| `GET` | `/api/teacher/subjects/{id}/students` | Teacher JWT | List enrolled students (no embeddings) |
| `GET` | `/api/teacher/attendance/records` | Teacher JWT | Grouped attendance session history |
| `POST` | `/api/attendance/analyze-face` | Teacher JWT | Scan classroom photo(s) for enrolled students |
| `POST` | `/api/attendance/analyze-voice` | Teacher JWT | Analyze sequential voice recording |
| `POST` | `/api/attendance/confirm` | Teacher JWT | Save verified attendance logs to Supabase |
| `GET` | `/api/student/subjects` | Student JWT | List enrolled subjects & attendance counts |
| `GET` | `/api/student/subjects/lookup/{code}` | Student JWT | Look up subject before QR auto-enrollment |
| `POST` | `/api/student/enroll` | Student JWT | Enroll in subject by code |
| `DELETE` | `/api/student/subjects/{id}/unenroll` | Student JWT | Unenroll from subject |
| `DELETE` | `/api/student/me` | Student JWT | Permanently delete student profile & biometrics |

---

## Security & Privacy

- All Supabase credentials and JWT secrets stay strictly server-side in `backend/.env` (excluded via `.gitignore`).
- Responses **never** include password hashes, `face_embedding`, or `voice_embedding`.
- Supabase tables enable **Row Level Security (RLS)** with default-deny for `anon`/`authenticated`.
- Uploaded classroom images and audio clips are processed in memory and not persisted to disk.
- Explicit biometric consent is required on registration; students can delete their profile via `DELETE /api/student/me`.

---

## Known Limitations & Future Improvements

- **VoiceID on Render Free (`512 MB RAM`):** `librosa`, `soundfile`, and `resemblyzer` (which pulls in `torch`) are commented out in `backend/requirements.txt` so the free 512 MB container runs FaceID reliably without OOM crashes. Voice Attendance returns HTTP `503` with a clear notice until re-enabled on a host with ≥ 2 GB RAM.
- **Anti-Spoofing / Liveness Detection:** Current FaceID login does **not** include liveness detection (blink/depth/challenge-response), so a printed photo or screen replay attack is a known limitation.
- **In-Memory Rate Limiter:** `backend/app/rate_limit.py` is process-local; use Redis or an API gateway if running multiple backend replicas.
- **Cold Starts:** Render Free tier sleeps after 15 minutes of inactivity (~30–60s wake on the first request).
- **Future Improvements:** Re-enable VoiceID on a ≥ 2 GB RAM host, add FaceID liveness detection, CSV/PDF attendance export, email/OAuth teacher login, UI button for student profile deletion, and automated Playwright E2E/visual regression tests.

## Verified Metrics (Measured Locally & Live)

- **Backend API:** `20` OpenAPI endpoints (`19` under `/api/*` + `GET /`).
- **Frontend:** `10` Angular components, `3` services, `386.24 kB` initial (`95.59 kB` transfer) production build, `0` `npm audit --omit=dev` vulnerabilities.
- **Database:** `5` Supabase PostgreSQL tables, `5` foreign keys, `9` performance indexes, default-deny RLS.
- **Tests:** `17/17` `pytest` passed (`48%` statement coverage), `26/26` live Supabase E2E assertions passed.
- **Local Benchmarks:** `/api/health` (`n=200`, in-process `TestClient`): `14.33 ms` avg, `22.61 ms` p95; `dlib` cold load: `3.5 s`, RSS delta: `+91.6 MB`. *(Face/voice recognition accuracy, precision/recall/F1, and FAR/FRR are not measured — no labeled dataset evaluated.)*

---

## License & Attribution

- SnapClass original architecture and brand assets are preserved from the original project source in `legacy/`.
- Face landmark & recognition models provided by [`ageitgey/face_recognition_models`](https://github.com/ageitgey/face_recognition_models) (MIT License) and `dlib` (Boost Software License).
- Voice encoder powered by [`resemblyzer`](https://github.com/resemble-ai/Resemblyzer) (Apache 2.0) and `librosa` (ISC).
- Frontend built with [Angular](https://angular.dev) (MIT), backend with [FastAPI](https://fastapi.tiangolo.com) (MIT).
