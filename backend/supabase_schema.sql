-- ============================================================================
-- SnapClass Complete Database Schema for Supabase (PostgreSQL)
-- Safe to execute multiple times (idempotent; never drops tables or records).
--
-- Tables verified against BOTH:
--   1. Original Streamlit app (legacy/ai-attendance-project-app-main/)
--   2. Migrated FastAPI backend (backend/app/database.py)
--
-- Required tables (5 total — no additional tables are needed):
--   public.teachers, public.students, public.subjects,
--   public.subject_students, public.attendance_logs
-- ============================================================================

-- 0. Ensure standard UUID/crypto helper extension is available (optional, safe)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. Helper Function for updated_at timestamps
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. Tables
-- ============================================================================

-- 2a. Teachers
CREATE TABLE IF NOT EXISTS public.teachers (
    teacher_id BIGSERIAL PRIMARY KEY,
    username   TEXT NOT NULL UNIQUE,
    password   TEXT NOT NULL,
    name       TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2b. Students (128-d dlib face_embedding, 256-d resemblyzer voice_embedding)
-- DOUBLE PRECISION[] preserves full precision and serializes directly to/from
-- Python list[float] via Supabase PostgREST JSON.
CREATE TABLE IF NOT EXISTS public.students (
    student_id      BIGSERIAL PRIMARY KEY,
    name            TEXT NOT NULL,
    face_embedding  DOUBLE PRECISION[],
    voice_embedding DOUBLE PRECISION[],
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2c. Subjects
CREATE TABLE IF NOT EXISTS public.subjects (
    subject_id   BIGSERIAL PRIMARY KEY,
    subject_code TEXT NOT NULL UNIQUE,
    name         TEXT NOT NULL,
    section      TEXT NOT NULL,
    teacher_id   BIGINT NOT NULL REFERENCES public.teachers(teacher_id) ON DELETE CASCADE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2d. Subject Enrollments (many-to-many between students and subjects)
CREATE TABLE IF NOT EXISTS public.subject_students (
    id         BIGSERIAL PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES public.students(student_id) ON DELETE CASCADE,
    subject_id BIGINT NOT NULL REFERENCES public.subjects(subject_id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_subject_students_enrollment UNIQUE (student_id, subject_id)
);

-- 2e. Attendance Logs
-- timestamp is stored as TEXT to match the exact ISO format string
-- ("%Y-%m-%dT%H:%M:%S") used by both the original Streamlit app and FastAPI.
CREATE TABLE IF NOT EXISTS public.attendance_logs (
    id         BIGSERIAL PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES public.students(student_id) ON DELETE CASCADE,
    subject_id BIGINT NOT NULL REFERENCES public.subjects(subject_id) ON DELETE CASCADE,
    timestamp  TEXT NOT NULL,
    is_present BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. Performance Indexes
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_teachers_username
    ON public.teachers(username);

CREATE INDEX IF NOT EXISTS idx_subjects_teacher_id
    ON public.subjects(teacher_id);

CREATE INDEX IF NOT EXISTS idx_subjects_subject_code
    ON public.subjects(subject_code);

CREATE INDEX IF NOT EXISTS idx_subject_students_student_id
    ON public.subject_students(student_id);

CREATE INDEX IF NOT EXISTS idx_subject_students_subject_id
    ON public.subject_students(subject_id);

CREATE INDEX IF NOT EXISTS idx_attendance_logs_student_id
    ON public.attendance_logs(student_id);

CREATE INDEX IF NOT EXISTS idx_attendance_logs_subject_id
    ON public.attendance_logs(subject_id);

CREATE INDEX IF NOT EXISTS idx_attendance_logs_timestamp
    ON public.attendance_logs(timestamp);

CREATE INDEX IF NOT EXISTS idx_attendance_logs_subject_timestamp
    ON public.attendance_logs(subject_id, timestamp);

-- ============================================================================
-- 4. updated_at Triggers (idempotent)
-- ============================================================================
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger WHERE tgname = 'trg_teachers_updated_at'
    ) THEN
        CREATE TRIGGER trg_teachers_updated_at
            BEFORE UPDATE ON public.teachers
            FOR EACH ROW
            EXECUTE FUNCTION public.set_updated_at();
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger WHERE tgname = 'trg_students_updated_at'
    ) THEN
        CREATE TRIGGER trg_students_updated_at
            BEFORE UPDATE ON public.students
            FOR EACH ROW
            EXECUTE FUNCTION public.set_updated_at();
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger WHERE tgname = 'trg_subjects_updated_at'
    ) THEN
        CREATE TRIGGER trg_subjects_updated_at
            BEFORE UPDATE ON public.subjects
            FOR EACH ROW
            EXECUTE FUNCTION public.set_updated_at();
    END IF;
END;
$$;

-- ============================================================================
-- 5. Row Level Security (RLS)
--
-- Your FastAPI backend uses a server-side Supabase secret key (sb_secret_*),
-- which has service_role privileges and bypasses RLS automatically.
--
-- Enabling RLS with NO permissive policies for anon/authenticated blocks all
-- direct public browser access to sensitive passwords and biometric embeddings
-- while allowing your FastAPI backend to perform all operations securely.
-- ============================================================================
ALTER TABLE public.teachers         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subject_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_logs  ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 6. Reload PostgREST schema cache immediately
-- ============================================================================
NOTIFY pgrst, 'reload schema';
