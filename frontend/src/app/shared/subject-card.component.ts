import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface CardStat {
  icon: string;
  label: string;
  value: number | string;
}

@Component({
  selector: 'app-subject-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="subject-card">
      <h3 class="subject-title">{{ name }}</h3>
      <p class="subject-meta">
        Code: <span class="code-pill">{{ code }}</span>
        <span class="sep">|</span>
        Section: <strong>{{ section }}</strong>
      </p>
      @if (stats.length > 0) {
        <div class="stats-row">
          @for (stat of stats; track stat.label) {
            <div class="stat-pill">
              <span>{{ stat.icon }}</span>
              <b>{{ stat.value }}</b>
              <span>{{ stat.label }}</span>
            </div>
          }
        </div>
      }
      <div class="card-footer">
        <ng-content />
      </div>
    </div>
  `,
  styles: [`
    .subject-card {
      background: #ffffff;
      border: 1px solid #0f172a;
      border-left: 8px solid #EB459E;
      border-radius: 20px;
      padding: 22px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      height: 100%;
    }
    .subject-title {
      font-family: 'Outfit', sans-serif;
      font-size: 1.35rem;
      font-weight: 800;
      color: #1e293b;
      margin: 0;
    }
    .subject-meta {
      color: #64748b;
      font-size: 0.95rem;
      margin: 0;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .code-pill {
      background: #E0E3FF;
      color: #5865F2;
      padding: 2px 10px;
      border-radius: 6px;
      font-weight: 700;
    }
    .stats-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .stat-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(235, 69, 158, 0.08);
      padding: 6px 12px;
      border-radius: 12px;
      font-size: 0.9rem;
      color: #1e293b;
    }
    .card-footer {
      margin-top: auto;
      padding-top: 6px;
    }
  `],
})
export class SubjectCardComponent {
  @Input({ required: true }) name = '';
  @Input({ required: true }) code = '';
  @Input({ required: true }) section = '';
  @Input() stats: CardStat[] = [];
}
