import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-manager-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="mgr-shell">
      <aside class="sb">
        <a routerLink="/manager/dashboard" class="sb-brand">Emerald</a>
        <nav class="sb-nav">
          <a routerLink="/manager/dashboard" routerLinkActive="on">Tổng quan</a>
          <a routerLink="/manager/apartments" routerLinkActive="on">Căn hộ</a>
          <a routerLink="/manager/residents" routerLinkActive="on">Cư dân</a>
          <a routerLink="/manager/invoices" routerLinkActive="on">Hóa đơn</a>
          <a routerLink="/manager/incidents" routerLinkActive="on">Sự cố</a>
        </nav>
        <div class="ft">
          <div class="ft-user">Ban quản lý · {{ auth.currentUser()?.fullName || 'Quản lý' }}</div>
          <div class="ft-actions">
            <a routerLink="/change-password" class="ft-link">Đổi mật khẩu</a>
            <span>·</span>
            <button type="button" class="ft-link" (click)="auth.logout()">Đăng xuất</button>
          </div>
        </div>
      </aside>
      <main class="mn">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [
    `
      .mgr-shell {
        min-height: 100vh;
        display: flex;
        background: var(--em-bg);
      }
      .sb {
        width: 210px;
        flex: none;
        background: #fff;
        border-right: 1px solid var(--em-border);
        padding: 20px 14px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        position: sticky;
        top: 0;
        height: 100vh;
      }
      .sb-brand {
        font-size: 19px;
        font-weight: 700;
        color: var(--em-primary);
        padding: 0 10px 16px;
        text-decoration: none;
      }
      .sb-nav {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .sb-nav a {
        padding: 9px 12px;
        border-radius: 8px;
        color: #4d5852;
        text-decoration: none;
        font-weight: 500;
        transition: background-color 0.12s ease, color 0.12s ease;
      }
      .sb-nav a:hover {
        background: #f3f2eb;
      }
      .sb-nav a.on {
        background: var(--em-primary-soft);
        color: var(--em-primary);
        font-weight: 600;
      }
      .ft {
        margin-top: auto;
        font-size: 12px;
        color: var(--em-muted);
        padding: 12px 10px 0;
        border-top: 1px solid var(--em-row-border);
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .ft-user {
        font-weight: 500;
        color: var(--em-text);
      }
      .ft-actions {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .ft-link {
        padding: 0;
        border: 0;
        background: none;
        font: inherit;
        color: var(--em-primary);
        cursor: pointer;
        text-decoration: none;
      }
      .ft-link:hover {
        text-decoration: underline;
      }
      .mn {
        flex: 1;
        min-width: 0;
        max-width: 1240px;
        padding: 26px 32px;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      @media (max-width: 820px) {
        .mgr-shell {
          flex-direction: column;
        }
        .sb {
          width: 100%;
          height: auto;
          position: static;
          border-right: 0;
          border-bottom: 1px solid var(--em-border);
        }
        .sb-nav {
          flex-direction: row;
          flex-wrap: wrap;
        }
        .mn {
          padding: 18px 16px;
        }
      }
    `,
  ],
})
export class ManagerLayoutComponent {
  readonly auth = inject(AuthService);
}
