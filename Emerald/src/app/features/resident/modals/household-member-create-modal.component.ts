import { Component, OnChanges, SimpleChanges, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Gender,
  HouseholdMemberCreateResponse,
  RESIDENCY_RELATION_LABELS,
  ResidencyRelation,
  extractApiErrorMessage,
} from '../../../core/models/api.models-barrel';
import { ResidentPortalService } from '../../../core/services/resident-portal.service';
import { ToastService } from '../../../core/services/toast.service';
import { ModalDialogComponent } from '../../../shared/components/modal-dialog.component';

@Component({
  selector: 'app-household-member-create-modal',
  standalone: true,
  imports: [FormsModule, ModalDialogComponent],
  template: `
    <app-modal-dialog
      [open]="open()"
      title="Thêm thành viên"
      [subtitle]="'Người đang ở cùng bạn trong căn hộ ' + apartmentCode()"
      [maxWidth]="580"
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
            <span class="lb">Quan hệ với chủ hộ *</span>
            <select class="i" name="relation" [(ngModel)]="relation">
              @for (opt of relationOptions; track opt.value) {
                <option [value]="opt.value">{{ opt.label }}</option>
              }
            </select>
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
            <span class="lb">Ngày sinh</span>
            <input class="i" type="date" name="birthDate" [(ngModel)]="birthDate" />
          </div>
          <div class="f">
            <span class="lb">Điện thoại</span>
            <input class="i" name="phone" [(ngModel)]="phone" placeholder="Không bắt buộc" />
          </div>
        </div>

        <div class="f">
          <span class="lb">CCCD</span>
          <input class="i" name="nationalId" [(ngModel)]="nationalId" placeholder="Không bắt buộc" />
        </div>

        <div class="nt">
          Thành viên không có tài khoản đăng nhập. Thành viên được tính là cư dân đang cư trú ngay sau khi thêm.
        </div>

        <div class="rw" style="justify-content: flex-end">
          <button type="button" class="bt bg" (click)="closed.emit()">Hủy</button>
          <button type="submit" class="bt" [disabled]="submitting()">
            {{ submitting() ? 'Đang thêm...' : 'Thêm thành viên' }}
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
export class HouseholdMemberCreateModalComponent implements OnChanges {
  private readonly portalService = inject(ResidentPortalService);
  private readonly toast = inject(ToastService);

  readonly open = input<boolean>(false);
  readonly apartmentCode = input<string>('');
  readonly closed = output<void>();
  readonly created = output<HouseholdMemberCreateResponse>();

  readonly submitting = signal(false);
  readonly errorMsg = signal('');

  fullName = '';
  relation: ResidencyRelation = 'SPOUSE';
  gender: Gender | '' = '';
  birthDate = '';
  phone = '';
  nationalId = '';

  readonly relationOptions: { value: ResidencyRelation; label: string }[] = [
    { value: 'SPOUSE', label: RESIDENCY_RELATION_LABELS.SPOUSE },
    { value: 'CHILD', label: RESIDENCY_RELATION_LABELS.CHILD },
    { value: 'PARENT', label: RESIDENCY_RELATION_LABELS.PARENT },
    { value: 'SIBLING', label: RESIDENCY_RELATION_LABELS.SIBLING },
    { value: 'OTHER', label: RESIDENCY_RELATION_LABELS.OTHER },
  ];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] && this.open()) {
      this.errorMsg.set('');
      this.fullName = '';
      this.relation = 'SPOUSE';
      this.gender = '';
      this.birthDate = '';
      this.phone = '';
      this.nationalId = '';
    }
  }

  submit(): void {
    this.errorMsg.set('');
    if (!this.fullName.trim()) {
      this.errorMsg.set('Vui lòng nhập họ tên thành viên.');
      return;
    }

    this.submitting.set(true);
    this.portalService
      .addHouseholdMember({
        fullName: this.fullName.trim(),
        relation: this.relation,
        gender: (this.gender as Gender) || null,
        birthDate: this.birthDate || null,
        phone: this.phone.trim() || null,
        nationalId: this.nationalId.trim() || null,
      })
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          this.toast.success(`Đã thêm thành viên ${res.fullName}.`);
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
