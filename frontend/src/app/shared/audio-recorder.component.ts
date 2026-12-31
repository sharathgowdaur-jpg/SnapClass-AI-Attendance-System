import { Component, EventEmitter, Input, OnDestroy, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-audio-recorder',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="audio-box">
      @if (error()) {
        <div class="sc-alert sc-alert-warning">{{ error() }}</div>
      }

      <p class="audio-hint">{{ hint }}</p>

      <div class="audio-actions">
        @if (!isRecording()) {
          <button type="button" class="sc-btn sc-btn-primary" (click)="startRecording()">
            🎙️ Start Recording
          </button>
        } @else {
          <button type="button" class="sc-btn sc-btn-secondary" (click)="stopRecording()">
            ⏹️ Stop Recording ({{ seconds() }}s)
          </button>
        }

        <label class="sc-btn sc-btn-outline file-label">
          Upload Audio
          <input type="file" accept="audio/*" (change)="onFileSelected($event)" hidden />
        </label>
      </div>

      @if (audioUrl()) {
        <div class="preview-wrap">
          <audio [src]="audioUrl()" controls></audio>
          <button type="button" class="sc-btn sc-btn-danger-ghost" (click)="clearAudio()">
            Clear
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    .audio-box {
      display: flex;
      flex-direction: column;
      gap: 12px;
      background: #f8faff;
      border: 1.5px solid #cbd5e1;
      border-radius: 18px;
      padding: 18px;
    }
    .audio-hint {
      color: #475569;
      font-size: 0.94rem;
      margin: 0;
    }
    .audio-actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }
    .file-label {
      cursor: pointer;
    }
    .preview-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    audio {
      flex: 1;
      min-width: 200px;
      max-width: 100%;
    }
  `],
})
export class AudioRecorderComponent implements OnDestroy {
  @Input() hint = 'Record a short phrase like "I am present, my name is Akash."';
  @Output() audioReady = new EventEmitter<Blob | null>();

  readonly isRecording = signal(false);
  readonly error = signal<string | null>(null);
  readonly audioUrl = signal<string | null>(null);
  readonly seconds = signal(0);

  private mediaRecorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: BlobPart[] = [];
  private timer: any = null;

  async startRecording(): Promise<void> {
    this.error.set(null);
    if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      this.error.set('Microphone access requires HTTPS on mobile and remote browsers. Please upload an audio file instead.');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.error.set('Microphone API is not supported in this browser. Please upload an audio file instead.');
      return;
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.chunks = [];
      const recorder = new MediaRecorder(this.stream);
      this.mediaRecorder = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) this.chunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: recorder.mimeType || 'audio/webm' });
        this.setAudioBlob(blob);
        this.cleanupStream();
      };

      recorder.start();
      this.isRecording.set(true);
      this.seconds.set(0);
      this.timer = setInterval(() => this.seconds.update((s) => s + 1), 1000);
    } catch (err: any) {
      if (err?.name === 'NotAllowedError') {
        this.error.set('Microphone permission denied. Please allow microphone access or upload an audio file.');
      } else {
        this.error.set('Unable to access microphone. Please upload an audio file instead.');
      }
    }
  }

  stopRecording(): void {
    if (this.mediaRecorder && this.isRecording()) {
      this.mediaRecorder.stop();
      this.isRecording.set(false);
    }
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.setAudioBlob(file);
      input.value = '';
    }
  }

  clearAudio(): void {
    const url = this.audioUrl();
    if (url) URL.revokeObjectURL(url);
    this.audioUrl.set(null);
    this.audioReady.emit(null);
  }

  private setAudioBlob(blob: Blob): void {
    const prev = this.audioUrl();
    if (prev) URL.revokeObjectURL(prev);
    this.audioUrl.set(URL.createObjectURL(blob));
    this.audioReady.emit(blob);
  }

  private cleanupStream(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
  }

  ngOnDestroy(): void {
    this.stopRecording();
    this.cleanupStream();
    const url = this.audioUrl();
    if (url) URL.revokeObjectURL(url);
  }
}
