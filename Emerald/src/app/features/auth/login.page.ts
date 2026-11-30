import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { extractApiErrorMessage } from '../../core/utils/formatters';
import { AuthSplitLayoutComponent } from '../../shared/layouts/auth-split-layout.component';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [FormsModule, AuthSplitLayoutComponent],
  template: `
    <app-auth-split-layout>
      <h1>Đăng nhập</h1>
      <p class="mu">Tài khoản do Ban quản lý cấp.</p>

      @if (errorMsg()) {
        <div class="nt nt-error">{{ errorMsg() }}</div>
      }

      <form (ngSubmit)="onSubmit()" class="login-form">
        <div class="f">
          <span class="lb">Tên đăng nhập</span>
          <input
            class="i"
            name="username"
            [(ngModel)]="username"
            autocomplete="username"
            aria-label="Tên đăng nhập"
            required
          />
        </div>
        <div class="f">
          <span class="lb">Mật khẩu</span>
          <input
            class="i"
            type="password"
            name="password"
            [(ngModel)]="password"
            autocomplete="current-password"
            aria-label="Mật khẩu"
            required
          />
        </div>
        <button type="submit" class="bt" [disabled]="loading()">
          {{ loading() ? 'Đang đăng nhập...' : 'Đăng nhập' }}
        </button>
      </form>

      <p class="mu">Quên mật khẩu? Liên hệ Ban quản lý để được đặt lại.</p>
    </app-auth-split-layout>
  `,
  styles: [
    `
      .login-form {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
    `,
  ],
})
export class LoginPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  username = '';
  password = '';
  readonly loading = signal(false);
  readonly errorMsg = signal('');

  onSubmit(): void {
    const u = this.username.trim();
    const p = this.password;
    if (!u || !p) {
      this.errorMsg.set('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }

    this.errorMsg.set('');
    this.loading.set(true);
    this.auth.login({ username: u, password: p }).subscribe({
      next: (me) => {
        this.loading.set(false);
        this.router.navigateByUrl(this.auth.resolveHomeUrl(me));
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(
          extractApiErrorMessage(
            err,
            'Tên đăng nhập hoặc mật khẩu không hợp lệ, hoặc tài khoản đã bị khóa.'
          )
        );
      },
    });
  }
}
