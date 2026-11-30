import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { extractApiErrorMessage } from '../../core/utils/formatters';
import { ModalDialogComponent } from './modal-dialog.component';

@Component({
  selector: 'app-change-password-modal',
  standalone: true,
  imports: [FormsModule, ModalDialogComponent],
  template: `
    <app-modal-dialog
      [open]="open()"
      title="Đổi mật khẩu"
      subtitle="Cập nhật mật khẩu đăng nhập tài khoản của bạn"
      [maxWidth]="460"
      (closed)="close()"
    >
      @if (errorMsg()) {
        <div class="nt nt-error">{{ errorMsg() }}</div>
      }

      <form (ngSubmit)="submit()" class="form-col">
        <div class="f">
          <span class="lb">Mật khẩu hiện tại *</span>
          <input
            class="i"
            type="password"
            name="currentPassword"
            [(ngModel)]="currentPassword"
            required
          />
        </div>
        <div class="f">
          <span class="lb">Mật khẩu mới *</span>
          <input
            class="i"
            type="password"
            name="newPassword"
            [(ngModel)]="newPassword"
            required
          />
        </div>
        <div class="f">
          <span class="lb">Nhập lại mật khẩu mới *</span>
          <input
            class="i"
            type="password"
            name="confirmPassword"
            [(ngModel)]="confirmPassword"
            required
          />
        </div>
        <p class="mu">Mật khẩu nên có ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.</p>
        <div class="rw" style="justify-content: flex-end">
          <button type="button" class="bt bg" (click)="close()">Hủy</button>
          <button type="submit" class="bt" [disabled]="submitting()">
            {{ submitting() ? 'Đang lưu...' : 'Đổi mật khẩu' }}
          </button>
        </div>
      </form>
    </app-modal-dialog>
  `,
  styles: [
    `
      .form-col {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
    `,
  ],
})
export class ChangePasswordModalComponent {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly open = input<boolean>(false);
  readonly closed = output<void>();

  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  readonly submitting = signal(false);
  readonly errorMsg = signal('');

  close(): void {
    this.currentPassword = '';
    this.newPassword = '';
    this.confirmPassword = '';
    this.errorMsg.set('');
    this.closed.emit();
  }

  submit(): void {
    this.errorMsg.set('');
    if (!this.currentPassword || !this.newPassword) {
      this.errorMsg.set('Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.');
      return;
    }
    if (this.newPassword.length < 8) {
      this.errorMsg.set('Mật khẩu mới cần có ít nhất 8 ký tự.');
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.errorMsg.set('Mật khẩu nhập lại không khớp.');
      return;
    }

    this.submitting.set(true);
    this.auth
      .changePassword({
        currentPassword: this.currentPassword,
        newPassword: this.newPassword,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.toast.success('Đã đổi mật khẩu thành công.');
          this.close();
        },
        error: (err) => {
          this.submitting.set(false);
          this.errorMsg.set(extractApiErrorMessage(err));
        },
      });
  }
}
