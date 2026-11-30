import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { extractApiErrorMessage } from '../../core/utils/formatters';
import { AuthSplitLayoutComponent } from '../../shared/layouts/auth-split-layout.component';

@Component({
  selector: 'app-first-password-change-page',
  standalone: true,
  imports: [FormsModule, RouterLink, AuthSplitLayoutComponent],
  template: `
    <app-auth-split-layout>
      <h1>{{ isFirstLogin() ? 'Đặt mật khẩu mới' : 'Đổi mật khẩu' }}</h1>
      <p class="mu">
        {{
          isFirstLogin()
            ? 'Đây là lần đăng nhập đầu tiên. Vui lòng đổi mật khẩu được cấp.'
            : 'Nhập mật khẩu hiện tại và mật khẩu mới để cập nhật tài khoản.'
        }}
      </p>

      @if (errorMsg()) {
        <div class="nt nt-error">{{ errorMsg() }}</div>
      }

      <form (ngSubmit)="onSubmit()" class="pw-form">
        <div class="f">
          <span class="lb">{{ isFirstLogin() ? 'Mật khẩu được cấp' : 'Mật khẩu hiện tại' }}</span>
          <input
            class="i"
            type="password"
            name="currentPassword"
            [(ngModel)]="currentPassword"
            autocomplete="current-password"
            required
          />
        </div>
        <div class="f">
          <span class="lb">Mật khẩu mới</span>
          <input
            class="i"
            type="password"
            name="newPassword"
            [(ngModel)]="newPassword"
            autocomplete="new-password"
            required
          />
        </div>
        <div class="f">
          <span class="lb">Nhập lại mật khẩu mới</span>
          <input
            class="i"
            type="password"
            name="confirmPassword"
            [(ngModel)]="confirmPassword"
            autocomplete="new-password"
            required
          />
        </div>

        <p class="mu">Mật khẩu nên có ít nhất 8 ký tự.</p>

        <button type="submit" class="bt" [disabled]="loading()">
          {{ loading() ? 'Đang lưu...' : 'Lưu và tiếp tục' }}
        </button>

        @if (!isFirstLogin()) {
          <a [routerLink]="backUrl()" class="mu" style="text-align: center">← Quay lại</a>
        } @else {
          <button type="button" class="link-action mu" (click)="auth.logout()">
            Đăng xuất tài khoản khác
          </button>
        }
      </form>
    </app-auth-split-layout>
  `,
  styles: [
    `
      .pw-form {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
    `,
  ],
})
export class FirstPasswordChangePageComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  readonly loading = signal(false);
  readonly errorMsg = signal('');

  readonly isFirstLogin = computed(() => !!this.auth.currentUser()?.mustChangePassword);
  readonly backUrl = computed(() =>
    this.auth.currentUser()?.role === 'MANAGER' ? '/manager/dashboard' : '/resident/profile'
  );

  onSubmit(): void {
    this.errorMsg.set('');
    if (!this.currentPassword || !this.newPassword) {
      this.errorMsg.set('Vui lòng nhập đầy đủ các trường mật khẩu.');
      return;
    }
    if (this.newPassword.length < 8) {
      this.errorMsg.set('Mật khẩu mới nên có ít nhất 8 ký tự.');
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.errorMsg.set('Mật khẩu nhập lại không khớp.');
      return;
    }

    this.loading.set(true);
    this.auth
      .changePassword({
        currentPassword: this.currentPassword,
        newPassword: this.newPassword,
      })
      .subscribe({
        next: (me) => {
          this.loading.set(false);
          this.toast.success('Đã cập nhật mật khẩu thành công.');
          this.router.navigateByUrl(this.auth.resolveHomeUrl(me));
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMsg.set(extractApiErrorMessage(err));
        },
      });
  }
}
