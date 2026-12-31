import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import {
  AttendanceAnalysisResponse,
  AttendanceRecordSummary,
  ShareSubjectResponse,
  SubjectSummary,
} from '../../core/models';
import { CameraCaptureComponent } from '../../shared/camera-capture.component';
import { AudioRecorderComponent } from '../../shared/audio-recorder.component';
import { SubjectCardComponent } from '../../shared/subject-card.component';
import { PortalFooterComponent } from '../../shared/portal-footer.component';

interface PhotoPreview {
  file: File;
  url: string;
}

@Component({
  selector: 'app-teacher',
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
            @if (auth.isTeacher()) {
              <div class="welcome-text">Welcome, <strong>{{ auth.teacherUser?.name }}</strong></div>
              <button type="button" class="sc-btn sc-btn-secondary" (click)="logout()">Logout</button>
            } @else {
              <a routerLink="/app" class="sc-btn sc-btn-secondary">Go back to Home</a>
            }
          </div>
        </header>

        <!-- Authenticated Teacher Dashboard -->
        @if (auth.isTeacher()) {
          <nav class="tabs-row" role="tablist">
            <button
              type="button"
              class="sc-btn"
              [class.sc-btn-primary]="activeTab() === 'take_attendance'"
              [class.sc-btn-dark]="activeTab() !== 'take_attendance'"
              (click)="switchTab('take_attendance')"
            >
              📸 Take Attendance
            </button>
            <button
              type="button"
              class="sc-btn"
              [class.sc-btn-primary]="activeTab() === 'manage_subjects'"
              [class.sc-btn-dark]="activeTab() !== 'manage_subjects'"
              (click)="switchTab('manage_subjects')"
            >
              📚 Manage Subjects
            </button>
            <button
              type="button"
              class="sc-btn"
              [class.sc-btn-primary]="activeTab() === 'attendance_records'"
              [class.sc-btn-dark]="activeTab() !== 'attendance_records'"
              (click)="switchTab('attendance_records')"
            >
              📊 Attendance Records
            </button>
          </nav>

          <hr class="divider" />

          <!-- Tab 1: Take Attendance -->
          @if (activeTab() === 'take_attendance') {
            <section>
              <h1>Take AI Attendance</h1>

              @if (loadingSubjects()) {
                <div class="center-loader">
                  <span class="sc-spinner sc-spinner-dark"></span> Loading your subjects...
                </div>
              } @else if (subjects().length === 0) {
                <div class="sc-alert sc-alert-warning">
                  You haven't created any subjects yet! Go to "Manage Subjects" to create one and begin.
                </div>
              } @else {
                <div class="subject-picker-row">
                  <div class="sc-field picker-field">
                    <label for="selected-sub">Select Subject</label>
                    <select id="selected-sub" class="sc-select" [(ngModel)]="selectedSubjectId">
                      @for (sub of subjects(); track sub.subject_id) {
                        <option [ngValue]="sub.subject_id">
                          {{ sub.name }} - {{ sub.subject_code }} ({{ sub.section }})
                        </option>
                      }
                    </select>
                  </div>
                  <button type="button" class="sc-btn sc-btn-primary picker-btn" (click)="openAddPhotosModal()">
                    ➕ Add Photos
                  </button>
                </div>

                @if (photos().length > 0) {
                  <h3 class="sub-heading">Added Photos ({{ photos().length }})</h3>
                  <div class="gallery-grid">
                    @for (p of photos(); track p.url; let i = $index) {
                      <div class="photo-tile">
                        <img [src]="p.url" [alt]="'Classroom Photo ' + (i + 1)" />
                        <div class="photo-caption">
                          <span>Photo {{ i + 1 }}</span>
                          <button type="button" class="tile-remove" (click)="removePhoto(i)" aria-label="Remove photo">&times;</button>
                        </div>
                      </div>
                    }
                  </div>
                }

                <div class="action-bar">
                  <button
                    type="button"
                    class="sc-btn sc-btn-dark"
                    [disabled]="photos().length === 0"
                    (click)="clearPhotos()"
                  >
                    🗑️ Clear all photos
                  </button>
                  <button
                    type="button"
                    class="sc-btn sc-btn-secondary"
                    [disabled]="photos().length === 0 || analyzingFace()"
                    (click)="runFaceAnalysis()"
                  >
                    @if (analyzingFace()) {
                      <span class="sc-spinner"></span> Scanning faces...
                    } @else {
                      🔍 Run Face Analysis
                    }
                  </button>
                  <button type="button" class="sc-btn sc-btn-primary" (click)="openVoiceModal()">
                    🎙️ Use Voice Attendance
                  </button>
                </div>
              }
            </section>
          }

          <!-- Tab 2: Manage Subjects -->
          @if (activeTab() === 'manage_subjects') {
            <section>
              <div class="section-head">
                <h1>Manage Subjects</h1>
                <button type="button" class="sc-btn sc-btn-primary" (click)="openCreateSubjectModal()">
                  + Create New Subject
                </button>
              </div>

              @if (loadingSubjects()) {
                <div class="center-loader">
                  <span class="sc-spinner sc-spinner-dark"></span> Loading subjects...
                </div>
              } @else if (subjects().length === 0) {
                <div class="sc-alert sc-alert-info">
                  No subjects found. Click "Create New Subject" above to get started.
                </div>
              } @else {
                <div class="cards-grid">
                  @for (sub of subjects(); track sub.subject_id) {
                    <app-subject-card
                      [name]="sub.name"
                      [code]="sub.subject_code"
                      [section]="sub.section"
                      [stats]="[
                        { icon: '🫂', label: 'Students', value: sub.total_students },
                        { icon: '🕰️', label: 'Classes', value: sub.total_classes }
                      ]"
                    >
                      <button
                        type="button"
                        class="sc-btn sc-btn-primary sc-btn-block"
                        (click)="openShareModal(sub)"
                      >
                        🔗 Share Code: {{ sub.subject_code }}
                      </button>
                    </app-subject-card>
                  }
                </div>
              }
            </section>
          }

          <!-- Tab 3: Attendance Records -->
          @if (activeTab() === 'attendance_records') {
            <section>
              <h1>Attendance Records</h1>

              @if (loadingRecords()) {
                <div class="center-loader">
                  <span class="sc-spinner sc-spinner-dark"></span> Loading records...
                </div>
              } @else if (recordsError()) {
                <div class="sc-alert sc-alert-error">{{ recordsError() }}</div>
              } @else if (records().length === 0) {
                <div class="sc-alert sc-alert-info">No attendance records saved yet.</div>
              } @else {
                <div class="sc-table-wrap">
                  <table class="sc-table">
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Subject</th>
                        <th>Subject Code</th>
                        <th>Attendance Stats</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (rec of records(); track rec.ts_group + rec.subject_code) {
                        <tr>
                          <td>{{ rec.time }}</td>
                          <td>{{ rec.subject }}</td>
                          <td><span class="code-pill">{{ rec.subject_code }}</span></td>
                          <td>{{ rec.attendance_stats }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </section>
          }
        } @else {
          <!-- Teacher Login / Register -->
          <main class="auth-panel">
            @if (authMode() === 'login') {
              <div class="auth-card">
                <h1>Login using password</h1>

                @if (authError()) {
                  <div class="sc-alert sc-alert-error">{{ authError() }}</div>
                }

                <form (ngSubmit)="submitLogin()">
                  <div class="sc-field">
                    <label for="login-user">Enter username</label>
                    <input
                      id="login-user"
                      name="username"
                      type="text"
                      class="sc-input"
                      [(ngModel)]="loginUsername"
                      placeholder="ananyaroy"
                      required
                    />
                  </div>
                  <div class="sc-field">
                    <label for="login-pass">Enter password</label>
                    <input
                      id="login-pass"
                      name="password"
                      type="password"
                      class="sc-input"
                      [(ngModel)]="loginPassword"
                      placeholder="Enter password"
                      required
                    />
                  </div>

                  <div class="auth-btn-row">
                    <button type="submit" class="sc-btn sc-btn-dark" [disabled]="submittingAuth()">
                      @if (submittingAuth()) { <span class="sc-spinner"></span> } @else { 🔑 Login }
                    </button>
                    <button type="button" class="sc-btn sc-btn-primary" (click)="setAuthMode('register')">
                      Register Instead
                    </button>
                  </div>
                </form>
              </div>
            } @else {
              <div class="auth-card">
                <h1>Register your teacher profile</h1>

                @if (authError()) {
                  <div class="sc-alert sc-alert-error">{{ authError() }}</div>
                }

                <form (ngSubmit)="submitRegister()">
                  <div class="sc-field">
                    <label for="reg-user">Enter username</label>
                    <input
                      id="reg-user"
                      name="regUsername"
                      type="text"
                      class="sc-input"
                      [(ngModel)]="regUsername"
                      placeholder="ananyaroy"
                      required
                    />
                  </div>
                  <div class="sc-field">
                    <label for="reg-name">Enter name</label>
                    <input
                      id="reg-name"
                      name="regName"
                      type="text"
                      class="sc-input"
                      [(ngModel)]="regName"
                      placeholder="Ananya Roy"
                      required
                    />
                  </div>
                  <div class="sc-field">
                    <label for="reg-pass">Enter password</label>
                    <input
                      id="reg-pass"
                      name="regPass"
                      type="password"
                      class="sc-input"
                      [(ngModel)]="regPassword"
                      placeholder="Minimum 6 characters"
                      required
                    />
                  </div>
                  <div class="sc-field">
                    <label for="reg-pass-confirm">Confirm your password</label>
                    <input
                      id="reg-pass-confirm"
                      name="regPassConfirm"
                      type="password"
                      class="sc-input"
                      [(ngModel)]="regPasswordConfirm"
                      placeholder="Re-enter password"
                      required
                    />
                  </div>

                  <div class="auth-btn-row">
                    <button type="submit" class="sc-btn sc-btn-dark" [disabled]="submittingAuth()">
                      @if (submittingAuth()) { <span class="sc-spinner"></span> } @else { 🔑 Register now }
                    </button>
                    <button type="button" class="sc-btn sc-btn-primary" (click)="setAuthMode('login')">
                      Login Instead
                    </button>
                  </div>
                </form>
              </div>
            }
          </main>
        }

        <app-portal-footer />
      </div>
    </div>

    <!-- Modal: Add Photos -->
    @if (showAddPhotosModal()) {
      <div class="sc-modal-backdrop" (click)="showAddPhotosModal.set(false)">
        <div class="sc-modal" (click)="$event.stopPropagation()">
          <div class="sc-modal-header">
            <h3>Capture or upload photos</h3>
            <button type="button" class="sc-modal-close" (click)="showAddPhotosModal.set(false)">&times;</button>
          </div>
          <p class="modal-desc">Add classroom photos to scan for attendance.</p>

          <div class="modal-tabs">
            <button
              type="button"
              class="sc-btn"
              [class.sc-btn-primary]="photoTab() === 'camera'"
              [class.sc-btn-dark]="photoTab() !== 'camera'"
              (click)="photoTab.set('camera')"
            >
              Camera
            </button>
            <button
              type="button"
              class="sc-btn"
              [class.sc-btn-primary]="photoTab() === 'upload'"
              [class.sc-btn-dark]="photoTab() !== 'upload'"
              (click)="photoTab.set('upload')"
            >
              Upload Photos
            </button>
          </div>

          @if (photoTab() === 'camera') {
            <app-camera-capture
              placeholder="Take a classroom snapshot"
              facingMode="environment"
              [autoStopOnCapture]="false"
              (photoCaptured)="addPhotoFile($event)"
            />
          } @else {
            <label class="dropzone">
              <span class="dz-icon">🖼️</span>
              <span>Click to select one or more classroom photos (JPG, PNG, JPEG)</span>
              <input type="file" accept="image/*" multiple (change)="onMultiUpload($event)" hidden />
            </label>
          }

          <div class="modal-footer-done">
            <button type="button" class="sc-btn sc-btn-primary sc-btn-block" (click)="showAddPhotosModal.set(false)">
              Done ({{ photos().length }} added)
            </button>
          </div>
        </div>
      </div>
    }

    <!-- Modal: Create Subject -->
    @if (showCreateSubjectModal()) {
      <div class="sc-modal-backdrop" (click)="showCreateSubjectModal.set(false)">
        <div class="sc-modal" (click)="$event.stopPropagation()">
          <div class="sc-modal-header">
            <h3>Create New Subject</h3>
            <button type="button" class="sc-modal-close" (click)="showCreateSubjectModal.set(false)">&times;</button>
          </div>

          @if (createSubError()) {
            <div class="sc-alert sc-alert-error">{{ createSubError() }}</div>
          }

          <div class="sc-field">
            <label for="sub-code">Subject Code</label>
            <input id="sub-code" class="sc-input" [(ngModel)]="newSubCode" placeholder="CS101" />
          </div>
          <div class="sc-field">
            <label for="sub-name">Subject Name</label>
            <input id="sub-name" class="sc-input" [(ngModel)]="newSubName" placeholder="Introduction to Computer Science" />
          </div>
          <div class="sc-field">
            <label for="sub-sec">Section</label>
            <input id="sub-sec" class="sc-input" [(ngModel)]="newSubSection" placeholder="A" />
          </div>

          <button
            type="button"
            class="sc-btn sc-btn-primary sc-btn-block"
            [disabled]="creatingSubject()"
            (click)="submitCreateSubject()"
          >
            @if (creatingSubject()) { <span class="sc-spinner"></span> Creating... } @else { Create Subject Now }
          </button>
        </div>
      </div>
    }

    <!-- Modal: Share Subject QR -->
    @if (shareData()) {
      <div class="sc-modal-backdrop" (click)="shareData.set(null)">
        <div class="sc-modal sc-modal-lg" (click)="$event.stopPropagation()">
          <div class="sc-modal-header">
            <h3>Share Class Link — {{ shareData()!.subject_name }}</h3>
            <button type="button" class="sc-modal-close" (click)="shareData.set(null)">&times;</button>
          </div>

          <div class="share-grid">
            <div>
              <h4 class="share-sub">Copy Link</h4>
              <div class="copy-box">{{ shareData()!.join_url }}</div>
              <button type="button" class="sc-btn sc-btn-outline sc-btn-block" (click)="copyText(shareData()!.join_url)">
                Copy Join URL
              </button>

              <h4 class="share-sub mt">Subject Code</h4>
              <div class="copy-box code-only">{{ shareData()!.subject_code }}</div>
              <button type="button" class="sc-btn sc-btn-primary sc-btn-block" (click)="copyText(shareData()!.subject_code)">
                Copy Code
              </button>
              <div class="sc-alert sc-alert-info mt">Share this link or QR code via WhatsApp or Email.</div>
            </div>
            <div class="qr-col">
              <h4 class="share-sub">Scan to Join</h4>
              <img [src]="shareData()!.qr_code_data_url" alt="QR Code to join class" class="qr-img" />
            </div>
          </div>
        </div>
      </div>
    }

    <!-- Modal: Voice Attendance -->
    @if (showVoiceModal()) {
      <div class="sc-modal-backdrop" (click)="showVoiceModal.set(false)">
        <div class="sc-modal" (click)="$event.stopPropagation()">
          <div class="sc-modal-header">
            <h3>Voice Attendance</h3>
            <button type="button" class="sc-modal-close" (click)="showVoiceModal.set(false)">&times;</button>
          </div>
          <p class="modal-desc">
            Record audio of students saying "I am present". AI will identify enrolled students from their voice profiles.
          </p>

          <app-audio-recorder
            hint="Record classroom audio or upload an audio clip (WAV, MP3, WEBM, OGG)."
            (audioReady)="voiceAttendanceBlob.set($event)"
          />

          <div class="modal-footer-done">
            <button
              type="button"
              class="sc-btn sc-btn-primary sc-btn-block"
              [disabled]="!voiceAttendanceBlob() || analyzingVoice()"
              (click)="runVoiceAnalysis()"
            >
              @if (analyzingVoice()) {
                <span class="sc-spinner"></span> Processing audio...
              } @else {
                Analyze Audio
              }
            </button>
          </div>
        </div>
      </div>
    }

    <!-- Modal: Attendance Results Review -->
    @if (analysisResult()) {
      <div class="sc-modal-backdrop" (click)="discardResults()">
        <div class="sc-modal sc-modal-lg" (click)="$event.stopPropagation()">
          <div class="sc-modal-header">
            <h3>Attendance Reports</h3>
            <button type="button" class="sc-modal-close" (click)="discardResults()">&times;</button>
          </div>
          <p class="modal-desc">
            Please review attendance before confirming.
            @if (analysisResult()!.num_faces_detected !== null && analysisResult()!.num_faces_detected !== undefined) {
              <span> Detected <strong>{{ analysisResult()!.num_faces_detected }}</strong> face(s).</span>
            }
          </p>

          <div class="sc-table-wrap">
            <table class="sc-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>ID</th>
                  <th>{{ analysisResult()!.mode === 'voice' ? 'Match Score' : 'Source' }}</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                @for (row of analysisResult()!.results; track row.student_id) {
                  <tr>
                    <td>{{ row.name }}</td>
                    <td>{{ row.student_id }}</td>
                    <td>{{ row.source }}</td>
                    <td>{{ row.status }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="result-btn-row">
            <button type="button" class="sc-btn sc-btn-outline" (click)="discardResults()">Discard</button>
            <button
              type="button"
              class="sc-btn sc-btn-primary"
              [disabled]="savingAttendance()"
              (click)="confirmAndSave()"
            >
              @if (savingAttendance()) { <span class="sc-spinner"></span> Saving... } @else { Confirm &amp; Save }
            </button>
          </div>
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
      margin-bottom: 24px;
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
    .tabs-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
    }
    .divider {
      border: none;
      border-top: 1.5px solid rgba(15, 23, 42, 0.12);
      margin: 20px 0 24px;
    }
    h1 {
      font-size: 2.2rem;
      margin-bottom: 18px;
      color: #0f172a;
    }
    .section-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }
    .section-head h1 {
      margin-bottom: 0;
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
    .subject-picker-row {
      display: flex;
      gap: 14px;
      align-items: flex-end;
      flex-wrap: wrap;
      margin-bottom: 24px;
    }
    .picker-field {
      flex: 1;
      min-width: 240px;
      margin-bottom: 0;
    }
    .picker-btn {
      min-height: 46px;
    }
    .sub-heading {
      font-family: 'Outfit', sans-serif;
      font-weight: 800;
      font-size: 1.2rem;
      margin-bottom: 12px;
    }
    .gallery-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
      margin-bottom: 24px;
    }
    .photo-tile {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 16px;
      overflow: hidden;
    }
    .photo-tile img {
      width: 100%;
      aspect-ratio: 4 / 3;
      object-fit: cover;
      display: block;
    }
    .photo-caption {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 10px;
      font-size: 0.85rem;
      font-weight: 600;
    }
    .tile-remove {
      background: #fee2e2;
      color: #b91c1c;
      border: none;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      cursor: pointer;
      font-size: 1rem;
      line-height: 1;
    }
    .action-bar {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
    }
    .cards-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 20px;
    }
    .code-pill {
      background: #E0E3FF;
      color: #5865F2;
      padding: 2px 10px;
      border-radius: 6px;
      font-weight: 700;
    }
    .auth-panel {
      max-width: 540px;
      margin: 12px auto 0;
    }
    .auth-card {
      background: #ffffff;
      border-radius: 28px;
      padding: 32px;
      border: 1px solid #cbd5e1;
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
    }
    .auth-card h1 {
      font-size: 2rem;
      text-align: center;
      margin-bottom: 24px;
    }
    .auth-btn-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-top: 20px;
    }
    .modal-desc {
      color: #475569;
      margin-bottom: 16px;
    }
    .modal-tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-bottom: 16px;
    }
    .dropzone {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 36px 20px;
      border: 2px dashed #5865F2;
      background: #f8faff;
      border-radius: 18px;
      cursor: pointer;
      text-align: center;
      font-weight: 600;
      color: #334155;
    }
    .dz-icon {
      font-size: 2.2rem;
    }
    .modal-footer-done {
      margin-top: 18px;
    }
    .share-grid {
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      gap: 24px;
      align-items: start;
    }
    .share-sub {
      font-family: 'Outfit', sans-serif;
      font-weight: 800;
      margin-bottom: 8px;
    }
    .copy-box {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 12px;
      padding: 10px 12px;
      font-family: monospace;
      font-size: 0.86rem;
      word-break: break-all;
      margin-bottom: 10px;
    }
    .code-only {
      font-size: 1.15rem;
      font-weight: 700;
      text-align: center;
    }
    .mt {
      margin-top: 14px;
    }
    .qr-col {
      text-align: center;
    }
    .qr-img {
      width: 100%;
      max-width: 240px;
      height: auto;
      border-radius: 14px;
      border: 1px solid #cbd5e1;
    }
    .result-btn-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-top: 18px;
    }
    @media (max-width: 900px) {
      .gallery-grid {
        grid-template-columns: repeat(2, 1fr);
      }
      .share-grid {
        grid-template-columns: 1fr;
      }
    }
    @media (max-width: 768px) {
      .tabs-row,
      .action-bar,
      .cards-grid,
      .auth-btn-row,
      .result-btn-row {
        grid-template-columns: 1fr;
      }
      h1 {
        font-size: 1.75rem;
      }
      .auth-card {
        padding: 24px 18px;
      }
      .dash-brand img {
        height: 52px;
      }
      .dash-brand h2 {
        font-size: 1.45rem;
      }
      .picker-btn {
        width: 100%;
      }
    }
  `],
})
export class TeacherComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  auth = inject(AuthService);

  readonly authMode = signal<'login' | 'register'>('login');
  readonly authError = signal<string | null>(null);
  readonly submittingAuth = signal(false);

  loginUsername = '';
  loginPassword = '';
  regUsername = '';
  regName = '';
  regPassword = '';
  regPasswordConfirm = '';

  readonly activeTab = signal<'take_attendance' | 'manage_subjects' | 'attendance_records'>('take_attendance');
  readonly subjects = signal<SubjectSummary[]>([]);
  readonly loadingSubjects = signal(false);
  selectedSubjectId: number | null = null;

  readonly records = signal<AttendanceRecordSummary[]>([]);
  readonly loadingRecords = signal(false);
  readonly recordsError = signal<string | null>(null);

  readonly photos = signal<PhotoPreview[]>([]);
  readonly showAddPhotosModal = signal(false);
  readonly photoTab = signal<'camera' | 'upload'>('camera');
  readonly analyzingFace = signal(false);

  readonly showVoiceModal = signal(false);
  readonly voiceAttendanceBlob = signal<Blob | null>(null);
  readonly analyzingVoice = signal(false);

  readonly analysisResult = signal<AttendanceAnalysisResponse | null>(null);
  readonly savingAttendance = signal(false);

  readonly showCreateSubjectModal = signal(false);
  readonly creatingSubject = signal(false);
  readonly createSubError = signal<string | null>(null);
  newSubCode = '';
  newSubName = '';
  newSubSection = '';

  readonly shareData = signal<ShareSubjectResponse | null>(null);

  ngOnInit(): void {
    if (this.auth.isTeacher()) {
      this.loadSubjects();
    }
  }

  setAuthMode(mode: 'login' | 'register'): void {
    this.authMode.set(mode);
    this.authError.set(null);
  }

  submitLogin(): void {
    if (!this.loginUsername.trim() || !this.loginPassword) {
      this.authError.set('Please enter both username and password.');
      return;
    }
    this.submittingAuth.set(true);
    this.authError.set(null);
    this.api.teacherLogin({ username: this.loginUsername.trim(), password: this.loginPassword }).subscribe({
      next: (res) => {
        this.submittingAuth.set(false);
        this.auth.setSession(res.access_token, 'teacher', res.user);
        this.toast.success('Welcome back! 👋');
        this.loadSubjects();
      },
      error: (err) => {
        this.submittingAuth.set(false);
        this.authError.set(err.message);
      },
    });
  }

  submitRegister(): void {
    if (!this.regUsername.trim() || !this.regName.trim() || !this.regPassword) {
      this.authError.set('All fields are required.');
      return;
    }
    if (this.regPassword.length < 6) {
      this.authError.set('Password must be at least 6 characters.');
      return;
    }
    if (this.regPassword !== this.regPasswordConfirm) {
      this.authError.set('Passwords do not match.');
      return;
    }
    this.submittingAuth.set(true);
    this.authError.set(null);
    this.api
      .teacherRegister({
        username: this.regUsername.trim(),
        name: this.regName.trim(),
        password: this.regPassword,
        password_confirm: this.regPasswordConfirm,
      })
      .subscribe({
        next: (res) => {
          this.submittingAuth.set(false);
          this.toast.success(res.message);
          this.loginUsername = this.regUsername.trim();
          this.setAuthMode('login');
        },
        error: (err) => {
          this.submittingAuth.set(false);
          this.authError.set(err.message);
        },
      });
  }

  switchTab(tab: 'take_attendance' | 'manage_subjects' | 'attendance_records'): void {
    this.activeTab.set(tab);
    if (tab === 'attendance_records') {
      this.loadRecords();
    } else {
      this.loadSubjects();
    }
  }

  loadSubjects(): void {
    this.loadingSubjects.set(true);
    this.api.getTeacherSubjects().subscribe({
      next: (list) => {
        this.subjects.set(list);
        if (list.length > 0 && (!this.selectedSubjectId || !list.some((s) => s.subject_id === this.selectedSubjectId))) {
          this.selectedSubjectId = list[0].subject_id;
        }
        this.loadingSubjects.set(false);
      },
      error: (err) => {
        this.loadingSubjects.set(false);
        this.toast.error(err.message);
      },
    });
  }

  loadRecords(): void {
    this.loadingRecords.set(true);
    this.recordsError.set(null);
    this.api.getAttendanceRecords().subscribe({
      next: (list) => {
        this.records.set(list);
        this.loadingRecords.set(false);
      },
      error: (err) => {
        this.recordsError.set(err.message);
        this.loadingRecords.set(false);
      },
    });
  }

  openAddPhotosModal(): void {
    this.showAddPhotosModal.set(true);
  }

  addPhotoFile(file: File): void {
    const url = URL.createObjectURL(file);
    this.photos.update((list) => [...list, { file, url }]);
    this.toast.success('Photo added!');
  }

  onMultiUpload(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    Array.from(input.files).forEach((f) => this.addPhotoFile(f));
    input.value = '';
  }

  removePhoto(idx: number): void {
    this.photos.update((list) => {
      const target = list[idx];
      if (target) URL.revokeObjectURL(target.url);
      return list.filter((_, i) => i !== idx);
    });
  }

  clearPhotos(): void {
    this.photos().forEach((p) => URL.revokeObjectURL(p.url));
    this.photos.set([]);
  }

  runFaceAnalysis(): void {
    if (!this.selectedSubjectId || this.photos().length === 0) return;
    this.analyzingFace.set(true);
    this.api.analyzeFaceAttendance(this.selectedSubjectId, this.photos().map((p) => p.file)).subscribe({
      next: (res) => {
        this.analyzingFace.set(false);
        this.analysisResult.set(res);
      },
      error: (err) => {
        this.analyzingFace.set(false);
        this.toast.error(err.message);
      },
    });
  }

  openVoiceModal(): void {
    this.voiceAttendanceBlob.set(null);
    this.showVoiceModal.set(true);
  }

  runVoiceAnalysis(): void {
    const audio = this.voiceAttendanceBlob();
    if (!this.selectedSubjectId || !audio) return;
    this.analyzingVoice.set(true);
    this.api.analyzeVoiceAttendance(this.selectedSubjectId, audio).subscribe({
      next: (res) => {
        this.analyzingVoice.set(false);
        this.showVoiceModal.set(false);
        this.analysisResult.set(res);
      },
      error: (err) => {
        this.analyzingVoice.set(false);
        this.toast.error(err.message);
      },
    });
  }

  discardResults(): void {
    this.analysisResult.set(null);
    this.clearPhotos();
    this.voiceAttendanceBlob.set(null);
  }

  confirmAndSave(): void {
    const res = this.analysisResult();
    if (!res) return;
    this.savingAttendance.set(true);
    this.api.confirmAttendance(res.subject_id, res.logs).subscribe({
      next: (saved) => {
        this.savingAttendance.set(false);
        this.toast.success(saved.message);
        this.discardResults();
        this.loadSubjects();
      },
      error: (err) => {
        this.savingAttendance.set(false);
        this.toast.error(err.message);
      },
    });
  }

  openCreateSubjectModal(): void {
    this.newSubCode = '';
    this.newSubName = '';
    this.newSubSection = '';
    this.createSubError.set(null);
    this.showCreateSubjectModal.set(true);
  }

  submitCreateSubject(): void {
    if (!this.newSubCode.trim() || !this.newSubName.trim() || !this.newSubSection.trim()) {
      this.createSubError.set('Please fill all the fields.');
      return;
    }
    this.creatingSubject.set(true);
    this.createSubError.set(null);
    this.api
      .createSubject({
        subject_code: this.newSubCode.trim(),
        name: this.newSubName.trim(),
        section: this.newSubSection.trim(),
      })
      .subscribe({
        next: () => {
          this.creatingSubject.set(false);
          this.showCreateSubjectModal.set(false);
          this.toast.success('Subject created successfully!');
          this.loadSubjects();
        },
        error: (err) => {
          this.creatingSubject.set(false);
          this.createSubError.set(err.message);
        },
      });
  }

  openShareModal(sub: SubjectSummary): void {
    this.api.shareSubject(sub.subject_id).subscribe({
      next: (data) => this.shareData.set(data),
      error: (err) => this.toast.error(err.message),
    });
  }

  async copyText(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.toast.success('Copied to clipboard!');
    } catch {
      this.toast.warning('Could not copy automatically. Please copy manually.');
    }
  }

  logout(): void {
    this.auth.clearSession();
    this.clearPhotos();
    this.subjects.set([]);
    this.records.set([]);
    this.analysisResult.set(null);
  }
}
