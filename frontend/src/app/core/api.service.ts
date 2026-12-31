import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import {
  AttendanceAnalysisResponse,
  AttendanceLogDraft,
  AttendanceRecordSummary,
  AuthResponse,
  FaceLoginResponse,
  ShareSubjectResponse,
  StudentSubjectCard,
  SubjectLookup,
  SubjectSummary,
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private baseUrl = environment.apiBaseUrl.replace(/\/$/, '');

  private authHeaders(): HttpHeaders {
    const token = this.auth.token();
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }

  private handleError(err: HttpErrorResponse) {
    let message = 'Something went wrong. Please try again.';
    if (err.status === 0) {
      message = 'Cannot reach the SnapClass API server. Please ensure the backend is running.';
    } else if (err.error?.detail) {
      message = typeof err.error.detail === 'string'
        ? err.error.detail
        : JSON.stringify(err.error.detail);
    } else if (err.message) {
      message = err.message;
    }
    return throwError(() => new Error(message));
  }

  // ---- Health ----
  healthCheck(): Observable<{ status: string; supabase_configured: boolean; face_ml_available: boolean; voice_ml_available: boolean }> {
    return this.http.get<any>(`${this.baseUrl}/api/health`).pipe(catchError((e) => this.handleError(e)));
  }

  // ---- Auth ----
  teacherRegister(payload: { username: string; name: string; password: string; password_confirm: string }): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.baseUrl}/api/auth/teacher/register`, payload).pipe(catchError((e) => this.handleError(e)));
  }

  teacherLogin(payload: { username: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/api/auth/teacher/login`, payload).pipe(catchError((e) => this.handleError(e)));
  }

  studentFaceLogin(photo: Blob): Observable<FaceLoginResponse> {
    const form = new FormData();
    form.append('photo', photo, 'face.jpg');
    return this.http.post<FaceLoginResponse>(`${this.baseUrl}/api/auth/student/face-login`, form).pipe(catchError((e) => this.handleError(e)));
  }

  studentRegister(name: string, photo: Blob, biometricConsent: boolean, audio?: Blob | null): Observable<AuthResponse> {
    const form = new FormData();
    form.append('name', name);
    form.append('biometric_consent', String(biometricConsent));
    form.append('photo', photo, 'face.jpg');
    if (audio) {
      form.append('audio', audio, 'voice.webm');
    }
    return this.http.post<AuthResponse>(`${this.baseUrl}/api/auth/student/register`, form).pipe(catchError((e) => this.handleError(e)));
  }

  // ---- Student ----
  getStudentSubjects(): Observable<StudentSubjectCard[]> {
    return this.http.get<StudentSubjectCard[]>(`${this.baseUrl}/api/student/subjects`, { headers: this.authHeaders() }).pipe(catchError((e) => this.handleError(e)));
  }

  lookupSubject(code: string): Observable<SubjectLookup> {
    return this.http.get<SubjectLookup>(`${this.baseUrl}/api/student/subjects/lookup/${encodeURIComponent(code)}`, { headers: this.authHeaders() }).pipe(catchError((e) => this.handleError(e)));
  }

  enrollStudent(subjectCode: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.baseUrl}/api/student/enroll`, { subject_code: subjectCode }, { headers: this.authHeaders() }).pipe(catchError((e) => this.handleError(e)));
  }

  unenrollStudent(subjectId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/api/student/subjects/${subjectId}/unenroll`, { headers: this.authHeaders() }).pipe(catchError((e) => this.handleError(e)));
  }

  // ---- Teacher ----
  getTeacherSubjects(): Observable<SubjectSummary[]> {
    return this.http.get<SubjectSummary[]>(`${this.baseUrl}/api/teacher/subjects`, { headers: this.authHeaders() }).pipe(catchError((e) => this.handleError(e)));
  }

  createSubject(payload: { subject_code: string; name: string; section: string }): Observable<SubjectSummary> {
    return this.http.post<SubjectSummary>(`${this.baseUrl}/api/teacher/subjects`, payload, { headers: this.authHeaders() }).pipe(catchError((e) => this.handleError(e)));
  }

  shareSubject(subjectId: number): Observable<ShareSubjectResponse> {
    return this.http.get<ShareSubjectResponse>(`${this.baseUrl}/api/teacher/subjects/${subjectId}/share`, { headers: this.authHeaders() }).pipe(catchError((e) => this.handleError(e)));
  }

  getAttendanceRecords(): Observable<AttendanceRecordSummary[]> {
    return this.http.get<AttendanceRecordSummary[]>(`${this.baseUrl}/api/teacher/attendance/records`, { headers: this.authHeaders() }).pipe(catchError((e) => this.handleError(e)));
  }

  // ---- Attendance ----
  analyzeFaceAttendance(subjectId: number, photos: File[]): Observable<AttendanceAnalysisResponse> {
    const form = new FormData();
    form.append('subject_id', String(subjectId));
    photos.forEach((p, idx) => form.append('photos', p, p.name || `photo_${idx + 1}.jpg`));
    return this.http.post<AttendanceAnalysisResponse>(`${this.baseUrl}/api/attendance/analyze-face`, form, { headers: this.authHeaders() }).pipe(catchError((e) => this.handleError(e)));
  }

  analyzeVoiceAttendance(subjectId: number, audio: Blob, filename = 'classroom.webm'): Observable<AttendanceAnalysisResponse> {
    const form = new FormData();
    form.append('subject_id', String(subjectId));
    form.append('audio', audio, filename);
    return this.http.post<AttendanceAnalysisResponse>(`${this.baseUrl}/api/attendance/analyze-voice`, form, { headers: this.authHeaders() }).pipe(catchError((e) => this.handleError(e)));
  }

  confirmAttendance(subjectId: number, logs: AttendanceLogDraft[]): Observable<{ message: string; count: number }> {
    return this.http.post<{ message: string; count: number }>(`${this.baseUrl}/api/attendance/confirm`, { subject_id: subjectId, logs }, { headers: this.authHeaders() }).pipe(catchError((e) => this.handleError(e)));
  }
}
