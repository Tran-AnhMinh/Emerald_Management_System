import { Component, OnChanges, SimpleChanges, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Gender,
  ResidentDetailResponse,
  extractApiErrorMessage,
} from '../../../core/models/api.models-barrel';
import { ResidentService } from '../../../core/services/resident.service';
import { ToastService } from '../../../core/services/toast.service';
import { ModalDialogComponent } from '../../../shared/components/modal-dialog.component';

@Component({
  selector: 'app-resident-edit-modal',
  standalone: true,
  imports: [FormsModule, ModalDialogComponent],
  template: `
    <app-modal-dialog
      [open]="open()"
      title="Chỉnh sửa hồ sơ"
      [subtitle]="subtitle()"
      [maxWidth]="600"
      (closed)="closed.emit()"
    >
      @if (errorMsg()) {
        <div class="nt nt-error">{{ errorMsg() }}</div>
      }

      <form (ngSubmit)="submit()" class="form-col">
        <div class="f">
          <span class="lb">Họ tên *</span>
          <input class="i" name="fullName" [(ngModel)]="fullName" required />
        </div>

        <div class="gr">
          <div class="f">
            <span class="lb">Ngày sinh</span>
            <input class="i" type="date" name="birthDate" [(ngModel)]="birthDate" />
          </div>
          <div class="f">
            <span class="lb">Giới tính</span>
            <select class="i" name="gender" [(ngModel)]="gender">
              <option value="">Không nêu</option>
              <option value="MALE">Nam</option>
              <option value="FEMALE">Nữ</option>
              <option value="OTHER">Khác</option>
            </select>
          </div>
        </div>

        <div class="gr">
          <div class="f">
            <span class="lb">Điện thoại</span>
            <input class="i" name="phone" [(ngModel)]="phone" />
          </div>
          <div class="f">
            <span class="lb">Email</span>
            <input class="i" type="email" name="email" [(ngModel)]="email" />
          </div>
        </div>

        <div class="f">
          <span class="lb">CCCD</span>
          <input
            class="i"
            name="nationalId"
            [(ngModel)]="nationalId"
            [placeholder]="
              resident()?.nationalIdMasked
                ? 'Đang lưu: ' + resident()!.nationalIdMasked + ' (để trống nếu giữ nguyên)'
                : 'Nhập số CCCD mới'
            "
          />
        </div>

        <div class="nt">
          Cư dân không tự sửa được hồ sơ. Mật khẩu: dùng Đặt lại mật khẩu ở trang hồ sơ.
        </div>

        <div class="rw" style="justify-content: flex-end">
          <button type="button" class="bt bg" (click)="closed.emit()">Hủy</button>
          <button type="submit" class="bt" [disabled]="submitting()">
            {{ submitting() ? 'Đang lưu...' : 'Lưu thay đổi' }}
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
        gap: 14px;
      }
    `,
  ],
})
export class ResidentEditModalComponent implements OnChanges {
  private readonly residentService = inject(ResidentService);
  private readonly toast = inject(ToastService);

  readonly open = input<boolean>(false);
  readonly resident = input<ResidentDetailResponse | null>(null);
  readonly closed = output<void>();
  readonly updated = output<ResidentDetailResponse>();

  readonly submitting = signal(false);
  readonly errorMsg = signal('');

  fullName = '';
  birthDate = '';
  gender: Gender | '' = '';
  phone = '';
  email = '';
  nationalId = '';

  readonly subtitle = computed(() => {
    const r = this.resident();
    if (!r) return '';
    const apt = r.currentResidency?.apartment.code;
    return apt ? `${r.fullName} · ${apt}` : r.fullName;
  });

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['open'] || changes['resident']) && this.open() && this.resident()) {
      const r = this.resident()!;
      this.errorMsg.set('');
      this.fullName = r.fullName || '';
      this.birthDate = r.birthDate || '';
      this.gender = r.gender || '';
      this.phone = r.phone || '';
      this.email = r.email || '';
      this.nationalId = '';
    }
  }

  submit(): void {
    const r = this.resident();
    if (!r) return;
    this.errorMsg.set('');

    if (!this.fullName.trim()) {
      this.errorMsg.set('Họ tên không được để trống.');
      return;
    }

    this.submitting.set(true);
    this.residentService
      .updateResident(r.id, {
        fullName: this.fullName.trim(),
        birthDate: this.birthDate || null,
        gender: (this.gender as Gender) || null,
        phone: this.phone.trim() || null,
        email: this.email.trim() || null,
        nationalId: this.nationalId.trim() || null,
      })
      .subscribe({
        next: (updated) => {
          this.submitting.set(false);
          this.toast.success('Đã cập nhật hồ sơ cư dân.');
          this.updated.emit(updated);
          this.closed.emit();
        },
        error: (err) => {
          this.submitting.set(false);
          this.errorMsg.set(extractApiErrorMessage(err));
        },
      });
  }
}
