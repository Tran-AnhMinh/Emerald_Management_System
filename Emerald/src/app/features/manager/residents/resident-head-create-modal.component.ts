import { Component, OnChanges, SimpleChanges, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ApartmentListItem,
  Gender,
  ResidentHeadCreateResponse,
  extractApiErrorMessage,
  generateTemporaryPassword,
  todayIsoDate,
} from '../../../core/models/api.models-barrel';
import { ApartmentService } from '../../../core/services/apartment.service';
import { ResidentService } from '../../../core/services/resident.service';
import { ToastService } from '../../../core/services/toast.service';
import { ModalDialogComponent } from '../../../shared/components/modal-dialog.component';

@Component({
  selector: 'app-resident-head-create-modal',
  standalone: true,
  imports: [FormsModule, ModalDialogComponent],
  template: `
    <app-modal-dialog
      [open]="open()"
      title="Thêm chủ hộ"
      subtitle="Tạo hồ sơ chủ hộ và tài khoản đăng nhập cho cư dân"
      [maxWidth]="640"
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
              <option value="MALE">Nam</option>
              <option value="FEMALE">Nữ</option>
              <option value="OTHER">Khác</option>
            </select>
          </div>
        </div>

        <div class="gr">
          <div class="f">
            <span class="lb">Số điện thoại *</span>
            <input
              class="i"
              name="phone"
              [(ngModel)]="phone"
              (ngModelChange)="onPhoneChange($event)"
              placeholder="0901234567"
            />
          </div>
          <div class="f">
            <span class="lb">Email</span>
            <input class="i" type="email" name="email" [(ngModel)]="email" />
          </div>
        </div>

        <div class="f">
          <span class="lb">CCCD</span>
          <input class="i" name="nationalId" [(ngModel)]="nationalId" />
        </div>

        <div class="gr">
          <div class="f">
            <span class="lb">Căn hộ (chưa có chủ hộ) *</span>
            <select class="i" name="apartmentId" [(ngModel)]="apartmentId" required>
              @if (availableApartments().length === 0) {
                <option value="">Không có căn hộ trống chủ hộ</option>
              }
              @for (apt of availableApartments(); track apt.id) {
                <option [value]="apt.id">
                  {{ apt.code }} · {{ apt.tower.name }}, tầng {{ apt.floor }}
                </option>
              }
            </select>
          </div>
          <div class="f">
            <span class="lb">Ngày bắt đầu cư trú *</span>
            <input class="i" type="date" name="startDate" [(ngModel)]="startDate" required />
          </div>
        </div>

        <div class="cd">
          <h2>Tài khoản đăng nhập</h2>
          <div class="gr">
            <div class="f">
              <span class="lb">Tên đăng nhập *</span>
              <input
                class="i"
                name="username"
                [(ngModel)]="username"
                (input)="usernameManuallyEdited = true"
                maxlength="20"
                required
              />
            </div>
            <div class="f">
              <span class="lb">Mật khẩu tạm thời *</span>
              <input class="i" name="temporaryPassword" [(ngModel)]="temporaryPassword" required />
            </div>
          </div>
          <button
            type="button"
            class="bt bg bt-sm"
            style="align-self: flex-start"
            (click)="randomizePassword()"
          >
            Tạo ngẫu nhiên
          </button>
          <p class="mu">
            Cư dân phải đổi mật khẩu ở lần đăng nhập đầu tiên. Gửi thông tin này cho cư dân sau khi tạo.
          </p>
        </div>

        <div class="rw" style="justify-content: flex-end">
          <button type="button" class="bt bg" (click)="closed.emit()">Hủy</button>
          <button type="submit" class="bt" [disabled]="submitting()">
            {{ submitting() ? 'Đang tạo...' : 'Tạo chủ hộ và tài khoản' }}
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
        gap: 13px;
      }
    `,
  ],
})
export class ResidentHeadCreateModalComponent implements OnChanges {
  private readonly apartmentService = inject(ApartmentService);
  private readonly residentService = inject(ResidentService);
  private readonly toast = inject(ToastService);

  readonly open = input<boolean>(false);
  readonly preselectedApartmentId = input<string | null>(null);
  readonly closed = output<void>();
  readonly created = output<ResidentHeadCreateResponse>();

  readonly availableApartments = signal<ApartmentListItem[]>([]);
  readonly submitting = signal(false);
  readonly errorMsg = signal('');

  fullName = '';
  birthDate = '';
  gender: Gender = 'MALE';
  phone = '';
  email = '';
  nationalId = '';
  apartmentId = '';
  startDate = todayIsoDate();
  username = '';
  temporaryPassword = '';
  usernameManuallyEdited = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] && this.open()) {
      this.resetForm();
      this.apartmentService.getApartments({ hasHead: false, pageSize: 100 }).subscribe({
        next: (res) => {
          const list = (res.items ?? []).filter((a) => a.status !== 'REPAIRING');
          this.availableApartments.set(list);
          const pre = this.preselectedApartmentId();
          if (pre && list.some((a) => a.id === pre)) {
            this.apartmentId = pre;
          } else {
            this.apartmentId = list[0]?.id ?? '';
          }
        },
        error: (err) => this.errorMsg.set(extractApiErrorMessage(err)),
      });
    }
  }

  private resetForm(): void {
    this.errorMsg.set('');
    this.fullName = '';
    this.birthDate = '';
    this.gender = 'MALE';
    this.phone = '';
    this.email = '';
    this.nationalId = '';
    this.startDate = todayIsoDate();
    this.username = '';
    this.temporaryPassword = generateTemporaryPassword();
    this.usernameManuallyEdited = false;
  }

  onPhoneChange(val: string): void {
    if (!this.usernameManuallyEdited) {
      this.username = val.replace(/\s+/g, '').slice(0, 20);
    }
  }

  randomizePassword(): void {
    this.temporaryPassword = generateTemporaryPassword();
  }

  submit(): void {
    this.errorMsg.set('');
    if (
      !this.fullName.trim() ||
      !this.apartmentId ||
      !this.startDate ||
      !this.username.trim() ||
      !this.temporaryPassword
    ) {
      this.errorMsg.set('Vui lòng nhập đầy đủ Họ tên, Căn hộ, Ngày bắt đầu, Tên đăng nhập và Mật khẩu.');
      return;
    }

    this.submitting.set(true);
    this.residentService
      .createResidentHead({
        fullName: this.fullName.trim(),
        birthDate: this.birthDate || null,
        gender: this.gender || null,
        phone: this.phone.trim() || null,
        email: this.email.trim() || null,
        nationalId: this.nationalId.trim() || null,
        apartmentId: this.apartmentId,
        startDate: this.startDate,
        username: this.username.trim(),
        temporaryPassword: this.temporaryPassword,
      })
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          this.toast.success(`Đã tạo chủ hộ và tài khoản "${res.username}".`);
          this.created.emit(res);
          this.closed.emit();
        },
        error: (err) => {
          this.submitting.set(false);
          this.errorMsg.set(extractApiErrorMessage(err));
        },
      });
  }
}
