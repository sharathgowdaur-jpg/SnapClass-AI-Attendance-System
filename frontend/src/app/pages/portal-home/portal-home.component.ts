import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PortalFooterComponent } from '../../shared/portal-footer.component';

@Component({
  selector: 'app-portal-home',
  standalone: true,
  imports: [RouterLink, PortalFooterComponent],
  template: `
    <div class="portal-page">
      <div class="top-bar">
        <a routerLink="/" class="back-home">&larr; Back to Home</a>
      </div>

      <header class="brand-header">
        <img src="/assets/img/logo.png" alt="SnapClass Logo" class="brand-logo" />
        <h1>SNAP<br />CLASS</h1>
      </header>

      <main class="role-grid">
        <div class="role-card">
          <h2>I'm Student</h2>
          <img
            src="https://i.ibb.co/844D9Lrt/mascot-student.png"
            alt="Student Mascot"
            class="mascot-img"
            (error)="onImgError($event)"
          />
          <a routerLink="/app/student" class="sc-btn sc-btn-primary role-btn">
            Student Portal <span>&#8599;</span>
          </a>
        </div>

        <div class="role-card">
          <h2>I'm Teacher</h2>
          <img
            src="https://i.ibb.co/CsmQQV6X/mascot-prof.png"
            alt="Teacher Mascot"
            class="mascot-img mascot-prof"
            (error)="onImgError($event)"
          />
          <a routerLink="/app/teacher" class="sc-btn sc-btn-primary role-btn">
            Teacher Portal <span>&#8599;</span>
          </a>
        </div>
      </main>

      <app-portal-footer [light]="true" />
    </div>
  `,
  styles: [`
    .portal-page {
      min-height: 100vh;
      background-color: #5865F2;
      padding: 24px 20px 32px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .top-bar {
      width: 100%;
      max-width: 980px;
      display: flex;
      justify-content: flex-start;
    }
    .back-home {
      color: #E0E3FF;
      text-decoration: none;
      font-weight: 700;
      padding: 8px 16px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.14);
      transition: background 0.2s ease;
    }
    .back-home:hover {
      background: rgba(255, 255, 255, 0.24);
    }
    .brand-header {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      margin: 24px 0 36px;
      gap: 10px;
    }
    .brand-logo {
      height: 92px;
      width: auto;
    }
    .brand-header h1 {
      color: #E0E3FF;
      font-size: 3.4rem;
      line-height: 1.05;
    }
    .role-grid {
      width: 100%;
      max-width: 920px;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 32px;
      margin: auto 0;
    }
    .role-card {
      background-color: #E0E3FF;
      border-radius: 56px;
      padding: 40px 28px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 24px;
      box-shadow: 0 20px 50px rgba(15, 23, 42, 0.18);
    }
    .role-card h2 {
      font-size: 2rem;
      color: #0f172a;
      line-height: 1;
    }
    .mascot-img {
      height: 130px;
      width: auto;
      object-fit: contain;
    }
    .mascot-prof {
      height: 140px;
    }
    .role-btn {
      padding: 14px 28px;
      font-size: 1.05rem;
    }
    @media (max-width: 768px) {
      .role-grid {
        grid-template-columns: 1fr;
        gap: 20px;
        max-width: 420px;
      }
      .role-card {
        border-radius: 36px;
        padding: 32px 20px;
      }
      .brand-header h1 {
        font-size: 2.6rem;
      }
    }
    @media (max-width: 480px) {
      .brand-header h1 {
        font-size: 2.1rem;
      }
      .role-card h2 {
        font-size: 1.6rem;
      }
    }
  `],
})
export class PortalHomeComponent {
  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (!img.src.endsWith('/assets/img/app_logo.png')) {
      img.src = '/assets/img/app_logo.png';
    }
  }
}
