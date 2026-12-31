import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { StudentSubjectCard, SubjectLookup } from '../../core/models';
import { CameraCaptureComponent } from '../../shared/camera-capture.component';
import { AudioRecorderComponent } from '../../shared/audio-recorder.component';
import { SubjectCardComponent } from '../../shared/subject-card.component';
import { PortalFooterComponent } from '../../shared/portal-footer.component';

@Component({
  selector: 'app-student',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    CameraCaptureComponent,
    AudioRecorderComponent,
    SubjectCardComponent,
    PortalFooterComponent,
  ],
  template: `
    <div class="dashboard-page">
      <div class="container">
        <!-- Header -->
        <header class="dash-header">
          <a routerLink="/app" class="dash-brand">
            <img src="/assets/img/logo.png" alt="SnapClass Logo" />
            <h2>SNAP<br />CLASS</h2>
          </a>

          <div class="dash-header-right">
            @if (auth.isStudent()) {
              <div class="welcome-text">Welcome, <strong>{{ auth.studentUser?.name }}</strong></div>
              <button type="button" class="sc-btn sc-btn-secondary" (click)="logout()">Logout</button>
            } @else {
              <a routerLink="/app" class="sc-btn sc-btn-secondary">Go back to Home</a>
            }
          </div>
        </header>

        <!-- Authenticated Student Dashboard -->
        @if (auth.isStudent()) {
          <section class="section-head">
            <div>
              <h1>Your Enrolled Subjects</h1>
              @if (pendingJoinCode()) {
                <p class="join-hint">Pending invite code: <strong>{{ pendingJoinCode() }}</strong></p>
              }
            </div>
            <button type="button" class="sc-btn sc-btn-primary" (click)="openEnrollModal()">
              + Enroll in Subject
            </button>
          </section>

          <hr class="divider" />

          @if (loadingSubjects()) {
            <div class="center-loader">
              <span class="sc-spinner sc-spinner-dark"></span>
              <span>Loading your enrolled subjects...</span>
            </div>
          } @else if (subjectsError()) {
            <div class="sc-alert sc-alert-error">{{ subjectsError() }}</div>
          } @else if (subjects().length === 0) {
            <div class="empty-card">
              <h3>No subjects enrolled yet</h3>
              <p>Click "Enroll in Subject" or scan a QR code shared by your teacher to join a class.</p>
              <button type="button" class="sc-btn sc-btn-primary" (click)="openEnrollModal()">
                Enroll in Your First Subject
              </button>
            </div>
          } @else {
            <div class="cards-grid">
              @for (sub of subjects(); track sub.subject_id) {
                <app-subject-card
                  [name]="sub.name"
                  [code]="sub.subject_code"
                  [section]="sub.section"
                  [stats]="[
                    { icon: '📅', label: 'Total', value: sub.total_classes },
                    { icon: '✅', label: 'Attended', value: sub.attended_classes }
                  ]"
                >
                  <button
                    type="button"
                    class="sc-btn sc-btn-dark sc-btn-block"
                    [disabled]="unenrollingId() === sub.subject_id"
                    (click)="unenroll(sub)"
                  >
                    @if (unenrollingId() === sub.subject_id) {
                      <span class="sc-spinner"></span>
                    } @else {
                      🗑️ Unenroll from this course
                    }
                  </button>
                </app-subject-card>
              }
            </div>
          }
        } @else {
          <!-- FaceID Login / Registration -->
          <main class="auth-panel">
            <h1>Login using FaceID</h1>
            @if (pendingJoinCode()) {
              <div class="sc-alert sc-alert-info">
                Sign in with FaceID (or register below) to complete enrollment for course code
                <strong>{{ pendingJoinCode() }}</strong>.
              </div>
            }

            @if (scanMessage()) {
              <div
                class="sc-alert"
                [class.sc-alert-warning]="scanStatus() === 'no_face' || scanStatus() === 'multiple_faces'"
                [class.sc-alert-info]="scanStatus() === 'not_recognized'"
                [class.sc-alert-error]="scanStatus() === 'error'"
              >
                {{ scanMessage() }}
              </div>
            }

            <div class="capture-card">
              @if (scanning()) {
                <div class="center-loader">
                  <span class="sc-spinner sc-spinner-dark"></span>
                  <span>AI is scanning your face...</span>
                </div>
              } @else {
                <app-camera-capture
                  placeholder="Position your face in the center and capture a clear photo to sign in."
                  facingMode="user"
                  (photoCaptured)="onFaceCaptured($event)"
                />
              }
            </div>

            @if (showRegistration()) {
              <div class="register-card">
                <h2>Register new Profile</h2>
                <p class="reg-sub">We captured your photo. Complete your profile below to create your account.</p>

                <div class="sc-field">
                  <label for="stu-name">Enter your name</label>
                  <input
                    id="stu-name"
                    type="text"
                    class="sc-input"
                    [(ngModel)]="newName"
                    placeholder="E.g. Hamza Rizvi"
                  />
                </div>

                <div class="voice-enroll-block">
                  <h3>Optional: Voice Enrollment</h3>
                  <p class="voice-note">Enroll your voice to support voice-only classroom attendance.</p>
                  <app-audio-recorder
                    hint="Record a short phrase like 'I am present, my name is Akash.'"
                    (audioReady)="voiceBlob.set($event)"
                  />
                </div>

                <label class="consent-row">
                  <input type="checkbox" [(ngModel)]="biometricConsent" />
                  <span>
                    I consent to SnapClass securely storing my facial (and optional voice) biometric embeddings for
                    attendance verification.
                  </span>
                </label>

                <button
                  type="button"
                  class="sc-btn sc-btn-primary sc-btn-block"
                  [disabled]="registering()"
                  (click)="registerStudent()"
                >
                  @if (registering()) {
                    <span class="sc-spinner"></span> Creating profile...
                  } @else {
                    Create Account
                  }
                </button>
              </div>
            }
          </main>
        }

        <app-portal-footer />
      </div>
    </div>

    <!-- Enroll Modal -->
    @if (showEnrollModal()) {
      <div class="sc-modal-backdrop" (click)="showEnrollModal.set(false)">
        <div class="sc-modal" (click)="$event.stopPropagation()">
          <div class="sc-modal-header">
            <h3>Enroll in Subject</h3>
            <button type="button" class="sc-modal-close" (click)="showEnrollModal.set(false)">&times;</button>
          </div>
          <p class="modal-desc">Enter the subject code provided by your teacher to enroll.</p>
          <div class="sc-field">
            <label for="join-code">Subject Code</label>
            <input
              id="join-code"
              type="text"
              class="sc-input"
              [(ngModel)]="enrollCode"
              placeholder="E.g. CS101"
              (keyup.enter)="submitEnroll()"
            />
          </div>
          @if (enrollError()) {
            <div class="sc-alert sc-alert-error">{{ enrollError() }}</div>
          }
          <button
            type="button"
            class="sc-btn sc-btn-primary sc-btn-block"
            [disabled]="enrolling()"
            (click)="submitEnroll()"
          >
            @if (enrolling()) {
              <span class="sc-spinner"></span> Enrolling...
            } @else {
              Enroll now
            }
          </button>
        </div>
      </div>
    }

    <!-- Auto-Enroll Modal (?join-code=) -->
    @if (autoEnrollData()) {
      <div class="sc-modal-backdrop" (click)="dismissAutoEnroll()">
        <div class="sc-modal" (click)="$event.stopPropagation()">
          <div class="sc-modal-header">
            <h3>Quick Enrollment</h3>
            <button type="button" class="sc-modal-close" (click)="dismissAutoEnroll()">&times;</button>
          </div>

          @if (autoEnrollData()!.already_enrolled) {
            <div class="sc-alert sc-alert-info">
              You're already enrolled in <strong>{{ autoEnrollData()!.name }}</strong> ({{ autoEnrollData()!.subject_code }}).
            </div>
            <button type="button" class="sc-btn sc-btn-primary sc-btn-block" (click)="dismissAutoEnroll()">
              Got it!
            </button>
          } @else {
            <p class="modal-desc">
              Would you like to enroll in <strong>{{ autoEnrollData()!.name }}</strong>
              ({{ autoEnrollData()!.subject_code }} &middot; Section {{ autoEnrollData()!.section }})?
            </p>
            <div class="modal-btn-row">
              <button type="button" class="sc-btn sc-btn-outline" (click)="dismissAutoEnroll()">
                No thanks
              </button>
              <button
                type="button"
                class="sc-btn sc-btn-primary"
                [disabled]="enrolling()"
                (click)="confirmAutoEnroll()"
              >
                @if (enrolling()) {
                  <span class="sc-spinner"></span> Joining...
                } @else {
                  Yes, enroll now!
                }
              </button>
            </div>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    .dashboard-page {
      min-height: 100vh;
      background-color: #E0E3FF;
      padding: 24px 20px 32px;
    }
    .container {
      max-width: 1060px;
      margin: 0 auto;
    }
    .dash-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 28px;
    }
    .dash-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      text-decoration: none;
    }
    .dash-brand img {
      height: 68px;
      width: auto;
    }
    .dash-brand h2 {
      color: #5865F2;
      font-size: 1.9rem;
      line-height: 0.95;
    }
    .dash-header-right {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }
    .welcome-text {
      font-size: 1.05rem;
      color: #1e293b;
    }
    .section-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
    }
    .section-head h1 {
      font-size: 2.3rem;
      color: #0f172a;
    }
    .join-hint {
      color: #475569;
      margin-top: 6px;
    }
    .divider {
      border: none;
      border-top: 1.5px solid rgba(15, 23, 42, 0.12);
      margin: 20px 0 28px;
    }
    .center-loader {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 40px 20px;
      font-weight: 600;
      color: #334155;
    }
    .cards-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 20px;
    }
    .empty-card {
      background: #ffffff;
      border-radius: 24px;
      border: 1px solid #cbd5e1;
      padding: 48px 24px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
    }
    .empty-card h3 {
      font-family: 'Outfit', sans-serif;
      font-size: 1.4rem;
      font-weight: 800;
    }
    .empty-card p {
      color: #64748b;
      max-width: 440px;
    }
    .auth-panel {
      max-width: 620px;
      margin: 0 auto;
    }
    .auth-panel h1 {
      text-align: center;
      font-size: 2.4rem;
      margin-bottom: 24px;
      color: #0f172a;
    }
    .capture-card,
    .register-card {
      background: #ffffff;
      border-radius: 28px;
      padding: 26px;
      border: 1px solid #cbd5e1;
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
      margin-bottom: 24px;
    }
    .register-card h2 {
      font-size: 1.7rem;
      margin-bottom: 8px;
    }
    .reg-sub {
      color: #64748b;
      margin-bottom: 18px;
    }
    .voice-enroll-block {
      margin: 18px 0;
    }
    .voice-enroll-block h3 {
      font-family: 'Outfit', sans-serif;
      font-size: 1.05rem;
      font-weight: 800;
      margin-bottom: 4px;
    }
    .voice-note {
      font-size: 0.9rem;
      color: #64748b;
      margin-bottom: 10px;
    }
    .consent-row {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      font-size: 0.92rem;
      color: #334155;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 12px;
      margin-bottom: 18px;
      cursor: pointer;
    }
    .consent-row input {
      margin-top: 3px;
      width: 18px;
      height: 18px;
      flex-shrink: 0;
    }
    .modal-desc {
      color: #475569;
      margin-bottom: 16px;
    }
    .modal-btn-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    @media (max-width: 768px) {
      .cards-grid {
        grid-template-columns: 1fr;
      }
      .section-head h1,
      .auth-panel h1 {
        font-size: 1.85rem;
      }
      .dash-brand img {
        height: 52px;
      }
      .dash-brand h2 {
        font-size: 1.45rem;
      }
      .modal-btn-row {
        grid-template-columns: 1fr;
      }
    }
  `],
})
export class StudentComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  auth = inject(AuthService);

  readonly subjects = signal<StudentSubjectCard[]>([]);
  readonly loadingSubjects = signal(false);
  readonly subjectsError = signal<string | null>(null);
  readonly unenrollingId = signal<number | null>(null);

  readonly scanning = signal(false);
  readonly scanStatus = signal<string | null>(null);
  readonly scanMessage = signal<string | null>(null);
  readonly showRegistration = signal(false);
  readonly registering = signal(false);
  readonly voiceBlob = signal<Blob | null>(null);

  readonly showEnrollModal = signal(false);
  readonly enrolling = signal(false);
  readonly enrollError = signal<string | null>(null);

  readonly pendingJoinCode = signal<string | null>(null);
  readonly autoEnrollData = signal<SubjectLookup | null>(null);

  newName = '';
  enrollCode = '';
  biometricConsent = false;
  private capturedFaceFile: File | null = null;

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const code = params.get('join-code');
      if (code && code.trim()) {
        this.pendingJoinCode.set(code.trim());
        if (this.auth.isStudent()) {
          this.checkAutoEnroll(code.trim());
        }
      }
    });

    if (this.auth.isStudent()) {
      this.loadSubjects();
    }
  }

  loadSubjects(): void {
    this.loadingSubjects.set(true);
    this.subjectsError.set(null);
    this.api.getStudentSubjects().subscribe({
      next: (list) => {
        this.subjects.set(list);
        this.loadingSubjects.set(false);
      },
      error: (err) => {
        this.subjectsError.set(err.message);
        this.loadingSubjects.set(false);
      },
    });
  }

  onFaceCaptured(file: File): void {
    this.capturedFaceFile = file;
    this.scanning.set(true);
    this.scanMessage.set(null);
    this.scanStatus.set(null);
    this.showRegistration.set(false);

    this.api.studentFaceLogin(file).subscribe({
      next: (res) => {
        this.scanning.set(false);
        this.scanStatus.set(res.status);
        this.scanMessage.set(res.message);

        if (res.status === 'authenticated' && res.access_token && res.student) {
          this.auth.setSession(res.access_token, 'student', res.student);
          this.toast.success(res.message);
          this.loadSubjects();
          const code = this.pendingJoinCode();
          if (code) {
            this.checkAutoEnroll(code);
          }
        } else if (res.status === 'not_recognized') {
          this.showRegistration.set(true);
        }
      },
      error: (err) => {
        this.scanning.set(false);
        this.scanStatus.set('error');
        this.scanMessage.set(err.message);
      },
    });
  }

  registerStudent(): void {
    if (!this.newName.trim()) {
      this.toast.warning('Please enter your name.');
      return;
    }
    if (!this.biometricConsent) {
      this.toast.warning('Please confirm biometric storage consent to register.');
      return;
    }
    if (!this.capturedFaceFile) {
      this.toast.error('Please capture your face photo first.');
      return;
    }

    this.registering.set(true);
    this.api
      .studentRegister(this.newName.trim(), this.capturedFaceFile, this.biometricConsent, this.voiceBlob())
      .subscribe({
        next: (res) => {
          this.registering.set(false);
          this.auth.setSession(res.access_token, 'student', res.user);
          this.toast.success(`Profile created! Hi ${this.newName.trim()}!`);
          this.showRegistration.set(false);
          this.loadSubjects();
          const code = this.pendingJoinCode();
          if (code) {
            this.checkAutoEnroll(code);
          }
        },
        error: (err) => {
          this.registering.set(false);
          this.toast.error(err.message);
        },
      });
  }

  openEnrollModal(): void {
    this.enrollCode = '';
    this.enrollError.set(null);
    this.showEnrollModal.set(true);
  }

  submitEnroll(): void {
    const code = this.enrollCode.trim();
    if (!code) {
      this.enrollError.set('Please enter a subject code.');
      return;
    }
    this.enrolling.set(true);
    this.enrollError.set(null);
    this.api.enrollStudent(code).subscribe({
      next: (res) => {
        this.enrolling.set(false);
        this.showEnrollModal.set(false);
        this.toast.success(res.message);
        this.loadSubjects();
      },
      error: (err) => {
        this.enrolling.set(false);
        this.enrollError.set(err.message);
      },
    });
  }

  unenroll(sub: StudentSubjectCard): void {
    this.unenrollingId.set(sub.subject_id);
    this.api.unenrollStudent(sub.subject_id).subscribe({
      next: () => {
        this.unenrollingId.set(null);
        this.toast.success(`Unenrolled from ${sub.name} successfully!`);
        this.loadSubjects();
      },
      error: (err) => {
        this.unenrollingId.set(null);
        this.toast.error(err.message);
      },
    });
  }

  private checkAutoEnroll(code: string): void {
    this.api.lookupSubject(code).subscribe({
      next: (lookup) => {
        this.autoEnrollData.set(lookup);
      },
      error: (err) => {
        this.toast.error(err.message);
        this.clearJoinCodeQuery();
      },
    });
  }

  confirmAutoEnroll(): void {
    const data = this.autoEnrollData();
    if (!data) return;
    this.enrolling.set(true);
    this.api.enrollStudent(data.subject_code).subscribe({
      next: (res) => {
        this.enrolling.set(false);
        this.toast.success(res.message);
        this.dismissAutoEnroll();
        this.loadSubjects();
      },
      error: (err) => {
        this.enrolling.set(false);
        this.toast.error(err.message);
      },
    });
  }

  dismissAutoEnroll(): void {
    this.autoEnrollData.set(null);
    this.clearJoinCodeQuery();
  }

  private clearJoinCodeQuery(): void {
    this.pendingJoinCode.set(null);
    this.router.navigate([], { relativeTo: this.route, queryParams: { 'join-code': null }, queryParamsHandling: 'merge' });
  }

  logout(): void {
    this.auth.clearSession();
    this.subjects.set([]);
    this.showRegistration.set(false);
    this.scanMessage.set(null);
    this.capturedFaceFile = null;
  }
}
