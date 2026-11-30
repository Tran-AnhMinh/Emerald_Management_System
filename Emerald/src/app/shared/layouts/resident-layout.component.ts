import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-resident-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="res-shell">
      <header class="res-header">
        <div class="res-nav">
          <a routerLink="/resident/home" class="res-brand">Emerald</a>
          <a routerLink="/resident/home" routerLinkActive="on">Trang chủ</a>
          <a routerLink="/resident/invoices" routerLinkActive="on">Hóa đơn</a>
          <a routerLink="/resident/incidents" routerLinkActive="on">Yêu cầu sự cố</a>
          <a routerLink="/resident/profile" routerLinkActive="on">Hồ sơ của tôi</a>
        </div>
        <div class="res-user">
          <span>
            {{ auth.currentUser()?.fullName }}
            @if (auth.currentUser()?.apartmentCode; as code) {
              · {{ code }}
            }
          </span>
          <button type="button" class="link-action" (click)="auth.logout()">Đăng xuất</button>
        </div>
      </header>
      <main class="res-main">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [
    `
      .res-shell {
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        background: var(--em-bg);
      }
      .res-header {
        background: #fff;
        border-bottom: 1px solid var(--em-border);
        padding: 14px 28px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
        position: sticky;
        top: 0;
        z-index: 10;
      }
      .res-nav {
        display: flex;
        align-items: center;
        gap: 24px;
        flex-wrap: wrap;
      }
      .res-brand {
        color: var(--em-primary);
        font-size: 18px;
        font-weight: 700;
        text-decoration: none;
      }
      .res-nav a:not(.res-brand) {
        color: #4d5852;
        font-weight: 400;
        text-decoration: none;
        padding: 4px 0;
        border-bottom: 2px solid transparent;
      }
      .res-nav a:not(.res-brand).on {
        color: var(--em-primary);
        font-weight: 600;
        border-bottom-color: var(--em-primary);
      }
      .res-user {
        display: flex;
        align-items: center;
        gap: 14px;
        font-size: 13px;
      }
      .res-main {
        width: 100%;
        max-width: 960px;
        margin: 0 auto;
        padding: 26px 28px;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
    `,
  ],
})
export class ResidentLayoutComponent {
  readonly auth = inject(AuthService);
}
