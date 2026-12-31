import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-portal-footer',
  standalone: true,
  template: `
    <footer class="portal-footer" [class.light-text]="light">
      <span>&copy; 2026 SnapClass AI &mdash; Built for educators &amp; students.</span>
    </footer>
  `,
  styles: [`
    .portal-footer {
      margin-top: 2.5rem;
      padding-bottom: 1.5rem;
      display: flex;
      gap: 8px;
      justify-content: center;
      align-items: center;
      font-weight: 600;
      color: #0f172a;
      font-size: 0.92rem;
      text-align: center;
    }
    .portal-footer.light-text {
      color: rgba(255, 255, 255, 0.9);
    }
  `],
})
export class PortalFooterComponent {
  @Input() light = false;
}
