export type UserRole = 'teacher' | 'student';

export interface TeacherUser {
  teacher_id: number;
  username: string;
  name: string;
}

export interface StudentUser {
  student_id: number;
  name: string;
  has_face_embedding: boolean;
  has_voice_embedding: boolean;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  role: UserRole;
  user: TeacherUser | StudentUser;
}

export interface FaceLoginResponse {
  status: 'authenticated' | 'not_recognized' | 'no_face' | 'multiple_faces';
  message: string;
  access_token?: string | null;
  token_type?: string;
  student?: StudentUser | null;
}

export interface SubjectSummary {
  subject_id: number;
  subject_code: string;
  name: string;
  section: string;
  teacher_id: number;
  total_students: number;
  total_classes: number;
}

export interface StudentSubjectCard {
  subject_id: number;
  subject_code: string;
  name: string;
  section: string;
  total_classes: number;
  attended_classes: number;
}

export interface SubjectLookup {
  subject_id: number;
  subject_code: string;
  name: string;
  section: string;
  already_enrolled: boolean;
}

export interface ShareSubjectResponse {
  subject_name: string;
  subject_code: string;
  join_url: string;
  qr_code_data_url: string;
}

export interface AttendanceResultRow {
  student_id: number;
  name: string;
  source: string;
  is_present: boolean;
  status: string;
}

export interface AttendanceLogDraft {
  student_id: number;
  subject_id: number;
  timestamp: string;
  is_present: boolean;
}

export interface AttendanceAnalysisResponse {
  subject_id: number;
  mode: 'face' | 'voice';
  num_faces_detected?: number | null;
  results: AttendanceResultRow[];
  logs: AttendanceLogDraft[];
}

export interface AttendanceRecordSummary {
  ts_group: string;
  time: string;
  subject: string;
  subject_code: string;
  present_count: number;
  total_count: number;
  attendance_stats: string;
}
