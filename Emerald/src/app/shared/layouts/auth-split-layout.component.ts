import { Component } from '@angular/core';

@Component({
  selector: 'app-auth-split-layout',
  standalone: true,
  template: `
    <div class="auth-shell">
      <div class="auth-card">
        <div class="auth-brand">
          <b class="brand-logo">Emerald</b>
          <p class="brand-desc">
            Hệ thống quản lý chung cư. Xem hóa đơn, gửi yêu cầu sự cố và theo dõi thông tin căn hộ.
          </p>
        </div>
        <div class="auth-form-pane">
          <div class="auth-form-inner">
            <ng-content />
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .auth-shell {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        background: var(--em-bg);
      }
      .auth-card {
        width: 100%;
        max-width: 960px;
        min-height: 560px;
        background: #fff;
        border: 1px solid var(--em-border);
        border-radius: 16px;
        overflow: hidden;
        display: flex;
        box-shadow: 0 6px 24px rgba(28, 42, 36, 0.06);
      }
      .auth-brand {
        width: 380px;
        flex: none;
        background: var(--em-primary);
        color: #fff;
        padding: 48px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 12px;
      }
      .brand-logo {
        font-size: 28px;
        letter-spacing: -0.02em;
      }
      .brand-desc {
        font-size: 14px;
        line-height: 1.55;
        opacity: 0.92;
      }
      .auth-form-pane {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 36px 28px;
      }
      .auth-form-inner {
        width: 100%;
        max-width: 340px;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      @media (max-width: 780px) {
        .auth-card {
          flex-direction: column;
          min-height: auto;
        }
        .auth-brand {
          width: 100%;
          padding: 28px;
        }
      }
    `,
  ],
})
export class AuthSplitLayoutComponent {}
