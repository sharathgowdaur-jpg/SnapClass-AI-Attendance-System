import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-toast-host',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="true">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast-item" [class]="'toast-item toast-' + toast.type">
          <span>{{ toast.message }}</span>
          <button type="button" class="toast-close" (click)="toastService.dismiss(toast.id)" aria-label="Dismiss">&times;</button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-stack {
      position: fixed;
      bottom: 20px;
      right: 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      z-index: 3000;
      max-width: min(380px, calc(100vw - 32px));
    }
    .toast-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 16px;
      border-radius: 14px;
      color: #ffffff;
      font-weight: 600;
      font-size: 0.92rem;
      box-shadow: 0 12px 28px rgba(15, 23, 42, 0.2);
      animation: slideIn 0.2s ease-out;
    }
    .toast-success { background: #16a34a; }
    .toast-error { background: #dc2626; }
    .toast-warning { background: #d97706; }
    .toast-info { background: #5865F2; }
    .toast-close {
      background: transparent;
      border: none;
      color: #ffffff;
      font-size: 1.25rem;
      line-height: 1;
      cursor: pointer;
    }
    @keyframes slideIn {
      from { transform: translateY(10px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }
    @media (max-width: 480px) {
      .toast-stack { right: 12px; left: 12px; bottom: 12px; max-width: none; }
    }
  `],
})
export class ToastHostComponent {
  toastService = inject(ToastService);
}
