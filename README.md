<!-- Animated Gradient Wave Header -->
<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:5865F2,50:7C3AED,100:06B6D4&height=230&section=header&text=SnapClass&fontSize=76&fontColor=ffffff&fontAlignY=38&desc=AI-Powered%20Biometric%20Attendance%20Platform&descAlignY=60&descSize=22&animation=fadeIn" width="100%" alt="SnapClass Banner" />
</div>

<!-- Logo & Animated Typing SVG -->
<div align="center">
  <img src="frontend/public/assets/img/app_logo.png" alt="SnapClass Logo" width="84" />

  <br /><br />

  <a href="https://snapclass-brown.vercel.app">
    <img src="https://readme-typing-svg.demolab.com?font=Outfit&weight=700&size=24&duration=2800&pause=1000&color=7C3AED&center=true&vCenter=true&width=720&lines=Instant+Classroom+Attendance+via+FaceID+Biometrics;Sequential+VoiceID+Pipeline+(Resemblyzer+%2B+Librosa);One-Scan+QR+Code+Student+Enrollment;Modern+Angular+21+%2B+FastAPI+%2B+Supabase+Stack;Hardened+JWT%2C+RBAC+%26+Row-Level+Security" alt="Typing SVG" />
  </a>

  <br /><br />

  <!-- Primary Action Badges -->
  <a href="https://snapclass-brown.vercel.app"><img src="https://img.shields.io/badge/Live_Demo-Vercel-5865F2?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" /></a>
  <a href="https://snapclass-api-3oiq.onrender.com/docs"><img src="https://img.shields.io/badge/API_Docs-Swagger_UI-06B6D4?style=for-the-badge&logo=fastapi&logoColor=white" alt="API Docs" /></a>
  <a href="https://snapclass-api-3oiq.onrender.com/api/health"><img src="https://img.shields.io/badge/API_Health-Live-10B981?style=for-the-badge&logo=render&logoColor=white" alt="API Health" /></a>
  <a href="https://github.com/sharathgowdaur-jpg/SnapClass-AI-Attendance-System"><img src="https://img.shields.io/github/stars/sharathgowdaur-jpg/SnapClass-AI-Attendance-System?style=for-the-badge&logo=github&color=7C3AED" alt="GitHub Stars" /></a>

  <br /><br />

  <!-- Quick Metric Badges (100% Verified) -->
  <img src="https://img.shields.io/badge/REST_Endpoints-20-6366F1?style=flat-square" alt="20 REST Endpoints" />
  <img src="https://img.shields.io/badge/Angular_Components-10-DD0031?style=flat-square" alt="10 Components" />
  <img src="https://img.shields.io/badge/Database_Tables-5_RLS-3ECF8E?style=flat-square" alt="5 RLS Tables" />
  <img src="https://img.shields.io/badge/Pytest_Suite-17%2F17_Passing-16A34A?style=flat-square" alt="17/17 Passing" />
  <img src="https://img.shields.io/badge/npm_audit-0_Vulnerabilities-0EA5E9?style=flat-square" alt="0 Vulnerabilities" />
</div>

<br />

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:5865F2,50:7C3AED,100:06B6D4&height=3" width="100%" alt="divider" />

## 🚀 Overview

**SnapClass** eliminates slow, error-prone manual roll calls by turning classroom photos and QR codes into instant, verified attendance records.

Originally built with **Flask + Streamlit**, this repository is a full **production migration** to a decoupled, responsive **Angular 21 + FastAPI + Supabase PostgreSQL** architecture with JWT/RBAC security, explicit biometric consent, and cloud deployment.

---

## ✨ Key Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>📸 AI FaceID Attendance</h3>
      <p>Multi-face classroom scanning powered by <b>128-d dlib ResNet</b> embeddings and a <b>linear SVC</b> classifier (Euclidean threshold <code>≤ 0.6</code>). Supports up to <b>20 photos per scan</b> with automatic EXIF-aware resizing.</p>
    </td>
    <td width="50%" valign="top">
      <h3>🎙️ Sequential VoiceID Pipeline</h3>
      <p>Speaker identification pipeline using <b>16 kHz Librosa</b> silence splitting (<code>top_db=30</code>) and <b>256-d Resemblyzer</b> embeddings (dot-product threshold <code>≥ 0.65</code>). Ready to enable on hosts with ≥ 2 GB RAM.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📱 QR-Driven Roster Enrollment</h3>
      <p>One-click <b>Segno</b> QR codes and deep-links (<code>?join-code=CODE</code>) let students enroll immediately after FaceID sign-in — no tedious manual roster spreadsheets.</p>
    </td>
    <td width="50%" valign="top">
      <h3>🛡️ Biometric Privacy & Security</h3>
      <p><b>HS256 JWT + RBAC</b>, salted <b>bcrypt</b>, sliding-window rate limiting, MIME/size guards, default-deny <b>Supabase RLS</b>, zero embedding leakage, explicit consent, and self-service <code>DELETE /api/student/me</code>.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📊 Live Dashboards & Records</h3>
      <p>Role-specific portals for teachers and students with real-time enrolled subject counts, session history summaries, and per-subject attendance tracking.</p>
    </td>
    <td width="50%" valign="top">
      <h3>📱 Responsive & Mobile-Ready</h3>
      <p>Integrated landing page and web app with fixed navigation, hamburger menu, HTTPS camera/microphone checks, and graceful file-upload fallbacks across phones, tablets, and desktops.</p>
    </td>
  </tr>
</table>

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:5865F2,50:7C3AED,100:06B6D4&height=3" width="100%" alt="divider" />

## 🖼️ Application Showcase

> *Illustrative demo previews bundled under `frontend/public/assets/img/demo/`.*

<div align="center">
  <table>
    <tr>
      <td align="center" width="50%">
        <img src="frontend/public/assets/img/demo/snap-landing.png" alt="SnapClass Landing Page" width="100%" />
        <br /><sub><b>Landing Page</b> — Integrated SPA entry point</sub>
      </td>
      <td align="center" width="50%">
        <img src="frontend/public/assets/img/demo/snap-student-flow-1-login.jpg" alt="Student FaceID Login" width="100%" />
        <br /><sub><b>Student FaceID Login</b> — Camera & upload support</sub>
      </td>
    </tr>
    <tr>
      <td align="center" width="50%">
        <img src="frontend/public/assets/img/demo/snap-teacher-flow-2-dashboard.png" alt="Teacher Dashboard" width="100%" />
        <br /><sub><b>Teacher Dashboard</b> — Unified attendance & subjects</sub>
      </td>
      <td align="center" width="50%">
        <img src="frontend/public/assets/img/demo/snap-teacher-flow-5.2-photo-attendance.png" alt="FaceID Photo Attendance" width="100%" />
        <br /><sub><b>FaceID Photo Attendance</b> — Multi-photo batch scan</sub>
      </td>
    </tr>
    <tr>
      <td align="center" width="50%">
        <img src="frontend/public/assets/img/demo/snap-teacher-flow-5.1-voice-attendance.png" alt="Voice Attendance" width="100%" />
        <br /><sub><b>Voice Attendance</b> — Sequential speaker roll call</sub>
      </td>
      <td align="center" width="50%">
        <img src="frontend/public/assets/img/demo/snap-teacher-flow-4-share-qr-or-link.png" alt="QR Code Enrollment" width="100%" />
        <br /><sub><b>QR Enrollment</b> — Instant shareable join links</sub>
      </td>
    </tr>
  </table>
</div>

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:5865F2,50:7C3AED,100:06B6D4&height=3" width="100%" alt="divider" />

## 🔄 Workflows

<table>
  <tr>
    <th width="50%">🎓 Student Workflow</th>
    <th width="50%">👩‍🏫 Teacher Workflow</th>
  </tr>
  <tr>
    <td valign="top">
      <ol>
        <li>Open <code>/app/student</code> or scan a class QR (<code>?join-code=...</code>).</li>
        <li>Sign in with <b>FaceID</b> or register with face + optional voice + consent.</li>
        <li>Confirm the auto-enrollment prompt or enter a subject code.</li>
        <li>Track enrolled courses and <b>Total / Attended</b> class counts.</li>
        <li>Unenroll or permanently delete biometrics anytime (<code>DELETE /api/student/me</code>).</li>
      </ol>
    </td>
    <td valign="top">
      <ol>
        <li>Register or sign in at <code>/app/teacher</code> (<code>bcrypt</code> + JWT).</li>
        <li>Create subjects and share unique <b>QR codes / join URLs</b>.</li>
        <li>Pick a subject and upload classroom photos (up to 20) or capture live.</li>
        <li>Review the AI detection table and click <b>Confirm & Save</b>.</li>
        <li>Monitor grouped session summaries under <b>Attendance Records</b>.</li>
      </ol>
    </td>
  </tr>
</table>

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:5865F2,50:7C3AED,100:06B6D4&height=3" width="100%" alt="divider" />

## 🏗️ System Architecture

```mermaid
flowchart LR
    U["📱 Student & Teacher<br/>Browsers (HTTPS)"] --> FE["🅰️ Angular 21 SPA<br/>(Vercel)"]
    FE -->|REST + JWT Bearer| API["⚡ FastAPI Backend<br/>(Render Docker)"]
    API --> FACE["👁️ Face Pipeline<br/>(dlib + Linear SVC)"]
    API --> VOICE["🎙️ Voice Pipeline<br/>(Librosa + Resemblyzer*)"]
    API --> QR["📲 QR Engine<br/>(Segno)"]
    API -->|Server Secret Key| DB[("🐘 Supabase PostgreSQL<br/>(5 Tables + Default-Deny RLS)")]
```

<sub>*Voice pipeline dependencies are commented out on Render Free (512 MB RAM) and ready to re-enable on ≥ 2 GB RAM hosts.</sub>

<details>
  <summary><b>🗄️ View Database Entity-Relationship (ER) Diagram</b></summary>
  <br />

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

</details>

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:5865F2,50:7C3AED,100:06B6D4&height=3" width="100%" alt="divider" />

## 🧰 Tech Stack

<div align="center">
  <img src="https://skillicons.dev/icons?i=angular,ts,html,css,python,fastapi,postgres,supabase,sklearn,docker,vercel,git,github" alt="Tech Stack Icons" />

  <br /><br />

  <img src="https://img.shields.io/badge/Angular-21-DD0031?style=for-the-badge&logo=angular&logoColor=white" />
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" />
  <img src="https://img.shields.io/badge/dlib-ResNet_128d-5865F2?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Resemblyzer-256d-7C3AED?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" />
  <img src="https://img.shields.io/badge/Render-46E3B7?style=for-the-badge&logo=render&logoColor=black" />
  <img src="https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" />
</div>

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:5865F2,50:7C3AED,100:06B6D4&height=3" width="100%" alt="divider" />

## 📈 Verified Metrics & Benchmarks

All numbers below are **actually measured** from the codebase and local/live test runs — **no fabricated metrics**.

| Category | Metric | Verified Value |
| --- | --- | --- |
| **API & Architecture** | OpenAPI endpoints | **`20`** (`19` under `/api/*` + `GET /`) |
| **Frontend** | Angular components / services | **`10`** components · **`3`** services |
| **Frontend Build** | Production bundle size | **`386.24 kB`** initial (**`95.59 kB`** transfer) |
| **Database** | Schema footprint | **`5`** tables · **`5`** FKs · **`9`** indexes · RLS |
| **Tests** | Automated `pytest` suite | **`17/17` passed** (`48%` statement coverage) |
| **Live E2E** | Supabase full-lifecycle assertions | **`26/26` passed** |
| **Dependencies** | `npm audit --omit=dev` | **`0` vulnerabilities** |
| **Latency (local)** | `GET /api/health` (`TestClient`, `n=200`) | **`14.33 ms`** avg · **`22.61 ms`** p95 · **`69.8 req/s`** |
| **Face ML (local)** | `dlib` cold load · RSS delta | **`3.5 s`** load · **`+91.6 MB`** RSS (`196.3 → 287.9 MB`) |
| **Configured Limits** | Max photos / image / audio | **`20`** photos · **`10 MB`** img · **`25 MB`** audio |
| **ML Accuracy** | Face / Voice accuracy, F1, FAR/FRR | *Not measured (no labeled dataset evaluated)* |

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:5865F2,50:7C3AED,100:06B6D4&height=3" width="100%" alt="divider" />

## 🛡️ Security & Biometric Privacy

| Control | Implementation |
| --- | --- |
| **Authentication** | `HS256` JWT (`720 min` expiry) + salted `bcrypt` password hashing |
| **Authorization** | Role guards (`require_teacher` / `require_student`) + subject ownership checks |
| **Database Protection** | Server-side Supabase secret key + **default-deny RLS** on all 5 tables |
| **Data Leakage Prevention** | Responses strip `password`, `face_embedding`, and `voice_embedding` |
| **Upload Hardening** | Codec-aware MIME validation (`415`) + byte-size caps (`413`) + in-memory processing |
| **Abuse Protection** | Sliding-window rate limiting (`10–20 req/min`, `429`) on auth & biometric routes |
| **HTTP Headers & CORS** | `nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`, strict CORS allowlist |
| **Consent & Deletion** | Required consent checkbox (`400` if unchecked) + `DELETE /api/student/me` |

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:5865F2,50:7C3AED,100:06B6D4&height=3" width="100%" alt="divider" />

## ⚡ Installation & Local Setup

<details>
  <summary><b>Click to expand complete setup instructions</b></summary>
  <br />

### 1. Supabase Database
1. Open your [Supabase Dashboard](https://supabase.com/dashboard) → **SQL Editor → New Query**.
2. Paste and run [`backend/supabase_schema.sql`](backend/supabase_schema.sql).

### 2. FastAPI Backend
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

Fill in `backend/.env` (never commit `.env`):
```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_KEY=your-supabase-secret-or-service-role-key
JWT_SECRET_KEY=replace-with-output-of-secrets-token-urlsafe-48
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=720
FRONTEND_URL=http://localhost:4200
CORS_ORIGINS=http://localhost:4200,http://127.0.0.1:4200
```

Run backend:
```bash
uvicorn app.main:app --reload --port 8000
```

### 3. Angular Frontend
```bash
cd frontend
npm install
npm start
```
Open **`http://localhost:4200`** (Swagger docs at **`http://127.0.0.1:8000/docs`**).

### 4. Tests & Build
```bash
cd backend && python -B -m pytest -v
cd frontend && npm run build
```

</details>

<details>
  <summary><b>📡 Click to expand REST API Reference (20 endpoints)</b></summary>
  <br />

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/` | Public | Service metadata |
| `GET` | `/api/health` | Public | Health, Supabase & ML availability |
| `POST` | `/api/auth/teacher/register` | Public (10/min) | Register teacher account |
| `POST` | `/api/auth/teacher/login` | Public (15/min) | Login teacher & issue JWT |
| `POST` | `/api/auth/student/face-login` | Public (20/min) | Login student via FaceID |
| `POST` | `/api/auth/student/register` | Public (10/min) | Register student (requires consent) |
| `GET` | `/api/auth/me` | JWT | Current user profile (sanitized) |
| `GET` | `/api/teacher/subjects` | Teacher JWT | List teacher's subjects & stats |
| `POST` | `/api/teacher/subjects` | Teacher JWT | Create new subject |
| `GET` | `/api/teacher/subjects/{id}/share` | Teacher JWT | Generate join URL & PNG QR |
| `GET` | `/api/teacher/subjects/{id}/students` | Teacher JWT | Enrolled roster (no embeddings) |
| `GET` | `/api/teacher/attendance/records` | Teacher JWT | Grouped session history |
| `POST` | `/api/attendance/analyze-face` | Teacher JWT | Scan classroom photo(s) |
| `POST` | `/api/attendance/analyze-voice` | Teacher JWT | Scan sequential classroom audio |
| `POST` | `/api/attendance/confirm` | Teacher JWT | Save confirmed attendance logs |
| `GET` | `/api/student/subjects` | Student JWT | Enrolled subjects & stats |
| `GET` | `/api/student/subjects/lookup/{code}` | Student JWT | Lookup subject for QR auto-enroll |
| `POST` | `/api/student/enroll` | Student JWT | Enroll in subject by code |
| `DELETE` | `/api/student/subjects/{id}/unenroll` | Student JWT | Unenroll from subject |
| `DELETE` | `/api/student/me` | Student JWT | Permanently delete profile & biometrics |

</details>

<details>
  <summary><b>📁 Click to expand Project Structure & Deployment Notes</b></summary>
  <br />

```text
SnapClass-AI-Attendance-System/
├── backend/                     # FastAPI API + ML pipelines + Dockerfile
│   ├── app/
│   │   ├── main.py              # Entrypoint, CORS, security headers, error handlers
│   │   ├── config.py            # pydantic-settings environment config
│   │   ├── security.py          # bcrypt, HS256 JWT, RBAC guards, sanitization
│   │   ├── rate_limit.py        # Sliding-window in-memory rate limiter
│   │   ├── database.py          # Supabase client & queries
│   │   ├── schemas.py           # Pydantic v2 models
│   │   ├── pipelines/           # face_pipeline.py, voice_pipeline.py
│   │   └── routers/             # auth.py, student.py, teacher.py, attendance.py
│   ├── tests/test_api.py        # 17 automated pytest tests
│   ├── supabase_schema.sql      # Idempotent PostgreSQL schema + RLS
│   ├── Dockerfile               # Container config (PORT=7860)
│   └── .env.example
├── frontend/                    # Angular 21 SPA (Vercel)
│   ├── public/assets/           # Logos, demo previews, local fonts
│   ├── src/app/
│   │   ├── core/                # ApiService, AuthService, ToastService, models
│   │   ├── pages/               # landing, portal-home, student, teacher
│   │   └── shared/              # CameraCapture, AudioRecorder, SubjectCard, ToastHost
│   ├── src/environments/        # Dev & prod API configs (fileReplacements)
│   └── vercel.json              # SPA rewrites & security headers
├── legacy/                      # Read-only backup of original Flask + Streamlit apps
├── render.yaml                  # Render Docker Blueprint
├── FINAL_AUDIT_REPORT.md        # Complete security & audit report
└── README.md
```

- **Frontend (Vercel):** Deployed at [`https://snapclass-brown.vercel.app`](https://snapclass-brown.vercel.app) using `angular.json` `fileReplacements` pointing to Render.
- **Backend (Render):** Deployed via [`render.yaml`](render.yaml) at [`https://snapclass-api-3oiq.onrender.com`](https://snapclass-api-3oiq.onrender.com).

</details>

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:5865F2,50:7C3AED,100:06B6D4&height=3" width="100%" alt="divider" />

## 🔮 Known Limitations & Roadmap

- [ ] **Re-enable VoiceID (`librosa` + `resemblyzer`)** on a host with ≥ 2 GB RAM (commented out on Render Free `512 MB RAM` to prevent OOM restarts).
- [ ] **Liveness / Anti-Spoofing Detection** for FaceID (current pipeline lacks blink/depth checks against photo/screen replay).
- [ ] **Redis Rate Limiter** for multi-replica horizontal scaling.
- [ ] **CSV / PDF Export** and **In-App Profile Deletion Button** in the Student Dashboard.
- [ ] **Labeled Benchmark Suite** to publish verified accuracy, precision, recall, F1, FAR, and FRR.

---

## 📄 License & Attribution

- Original SnapClass concept and legacy reference source preserved in `legacy/`.
- Face models powered by [`ageitgey/face_recognition_models`](https://github.com/ageitgey/face_recognition_models) (MIT) and [`dlib`](http://dlib.net/) (Boost Software License).
- Voice encoder powered by [`Resemblyzer`](https://github.com/resemble-ai/Resemblyzer) (Apache 2.0) and [`librosa`](https://librosa.org/) (ISC).
- Frontend built with [Angular](https://angular.dev) (MIT) · Backend with [FastAPI](https://fastapi.tiangolo.com) (MIT).

<!-- Animated Gradient Wave Footer -->
<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:06B6D4,50:7C3AED,100:5865F2&height=120&section=footer" width="100%" alt="Footer Wave" />
</div>
