import { Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-camera-capture',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="cam-box">
      @if (error()) {
        <div class="sc-alert sc-alert-warning">{{ error() }}</div>
      }

      @if (!isStreaming()) {
        <div class="cam-placeholder">
          <div class="cam-icon">📷</div>
          <p>{{ placeholder }}</p>
          <div class="cam-actions">
            <button type="button" class="sc-btn sc-btn-primary" (click)="startCamera()">
              Start Camera
            </button>
            <label class="sc-btn sc-btn-outline file-label">
              Upload / Take Photo
              <input type="file" accept="image/*" [attr.capture]="facingMode === 'user' ? 'user' : 'environment'" (change)="onFileSelected($event)" hidden />
            </label>
          </div>
        </div>
      } @else {
        <div class="video-wrap">
          <video #videoEl autoplay playsinline muted></video>
        </div>
        <div class="cam-actions">
          <button type="button" class="sc-btn sc-btn-primary" (click)="capturePhoto()">
            Capture Snapshot
          </button>
          <button type="button" class="sc-btn sc-btn-outline" (click)="stopCamera()">
            Close Camera
          </button>
        </div>
      }
      <canvas #canvasEl class="hidden-canvas"></canvas>
    </div>
  `,
  styles: [`
    .cam-box {
      display: flex;
      flex-direction: column;
      gap: 12px;
      width: 100%;
    }
    .cam-placeholder {
      background: #f8faff;
      border: 2px dashed #cbd5e1;
      border-radius: 20px;
      padding: 28px 20px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }
    .cam-icon {
      font-size: 2.5rem;
    }
    .cam-placeholder p {
      color: #475569;
      margin: 0;
      max-width: 360px;
    }
    .video-wrap {
      width: 100%;
      border-radius: 20px;
      overflow: hidden;
      background: #0f172a;
      aspect-ratio: 4 / 3;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    video {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .cam-actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      justify-content: center;
    }
    .file-label {
      cursor: pointer;
    }
    .hidden-canvas {
      display: none;
    }
  `],
})
export class CameraCaptureComponent implements OnDestroy {
  @Input() placeholder = 'Position your face in the center';
  @Input() facingMode: 'user' | 'environment' = 'user';
  @Input() autoStopOnCapture = true;
  @Output() photoCaptured = new EventEmitter<File>();

  @ViewChild('videoEl') videoRef?: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasEl') canvasRef?: ElementRef<HTMLCanvasElement>;

  readonly isStreaming = signal(false);
  readonly error = signal<string | null>(null);
  private stream: MediaStream | null = null;

  async startCamera(): Promise<void> {
    this.error.set(null);
    if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      this.error.set('Camera access requires HTTPS on mobile and remote browsers. You can still use "Upload / Take Photo".');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.error.set('Camera API is not supported in this browser. Please use "Upload / Take Photo".');
      return;
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: this.facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      this.isStreaming.set(true);
      setTimeout(() => {
        if (this.videoRef?.nativeElement && this.stream) {
          this.videoRef.nativeElement.srcObject = this.stream;
        }
      }, 0);
    } catch (err: any) {
      if (err?.name === 'NotAllowedError') {
        this.error.set('Camera permission was denied. Please allow camera access in your browser settings or upload a photo.');
      } else if (err?.name === 'NotFoundError') {
        this.error.set('No camera device found. Please upload a photo instead.');
      } else {
        this.error.set('Unable to access camera. Please try uploading a photo instead.');
      }
    }
  }

  capturePhoto(): void {
    const video = this.videoRef?.nativeElement;
    const canvas = this.canvasRef?.nativeElement;
    if (!video || !canvas) return;

    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `capture_${Date.now()}.jpg`, { type: 'image/jpeg' });
        this.photoCaptured.emit(file);
        if (this.autoStopOnCapture) {
          this.stopCamera();
        }
      },
      'image/jpeg',
      0.92
    );
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.photoCaptured.emit(file);
      input.value = '';
    }
  }

  stopCamera(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.isStreaming.set(false);
  }

  ngOnDestroy(): void {
    this.stopCamera();
  }
}
