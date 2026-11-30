import { Component, OnChanges, SimpleChanges, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ApartmentResidencyItem,
  RESIDENCY_RELATION_LABELS,
  VehicleItem,
  VehicleQuota,
  VehicleType,
  extractApiErrorMessage,
  todayIsoDate,
} from '../../../core/models/api.models-barrel';
import { ApartmentService } from '../../../core/services/apartment.service';
import { ToastService } from '../../../core/services/toast.service';
import { ModalDialogComponent } from '../../../shared/components/modal-dialog.component';

@Component({
  selector: 'app-vehicle-create-modal',
  standalone: true,
  imports: [FormsModule, ModalDialogComponent],
  template: `
    <app-modal-dialog
      [open]="open()"
      title="Thêm phương tiện"
      [subtitle]="subtitle()"
      [maxWidth]="560"
      (closed)="closed.emit()"
    >
      @if (errorMsg()) {
        <div class="nt nt-error">{{ errorMsg() }}</div>
      }

      @if (residencies().length === 0 && !loading()) {
        <div class="nt">Căn hộ chưa có cư dân đang cư trú nên chưa thể đăng ký thẻ xe.</div>
      }

      <form (ngSubmit)="submit()" class="form-col">
        <div class="gr">
          <div class="f">
            <span class="lb">Loại xe *</span>
            <select class="i" name="type" [(ngModel)]="type">
              <option value="MOTORBIKE">Xe máy</option>
              <option value="CAR">Ô tô</option>
            </select>
          </div>
          <div class="f">
            <span class="lb">Biển số *</span>
            <input
              class="i"
              name="plateNumber"
              [(ngModel)]="plateNumber"
              placeholder="Ví dụ: 29B1-123.45"
              required
            />
          </div>
        </div>

        <div class="gr">
          <div class="f">
            <span class="lb">Số thẻ *</span>
            <input
              class="i"
              name="cardNumber"
              [(ngModel)]="cardNumber"
              placeholder="Ví dụ: T-0500"
              required
            />
          </div>
          <div class="f">
            <span class="lb">Ngày cấp thẻ *</span>
            <input class="i" type="date" name="issuedAt" [(ngModel)]="issuedAt" required />
          </div>
        </div>

        <div class="f">
          <span class="lb">Người sử dụng *</span>
          <select class="i" name="userResidentId" [(ngModel)]="userResidentId" required>
            @for (r of residencies(); track r.resident.id) {
              <option [value]="r.resident.id">
                {{ r.resident.fullName }} · {{ roleText(r) }}
              </option>
            }
          </select>
        </div>

        <p class="mu">Phí gửi xe được tính vào hóa đơn kỳ sau.</p>

        <div class="rw" style="justify-content: flex-end">
          <button type="button" class="bt bg" (click)="closed.emit()">Hủy</button>
          <button
            type="submit"
            class="bt"
            [disabled]="submitting() || residencies().length === 0"
          >
            {{ submitting() ? 'Đang thêm...' : 'Thêm phương tiện' }}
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
export class VehicleCreateModalComponent implements OnChanges {
  private readonly apartmentService = inject(ApartmentService);
  private readonly toast = inject(ToastService);

  readonly open = input<boolean>(false);
  readonly apartmentId = input.required<string>();
  readonly apartmentCode = input<string>('');
  readonly quotas = input<VehicleQuota[]>([]);
  readonly closed = output<void>();
  readonly created = output<VehicleItem>();

  readonly residencies = signal<ApartmentResidencyItem[]>([]);
  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly errorMsg = signal('');

  type: VehicleType = 'MOTORBIKE';
  plateNumber = '';
  cardNumber = '';
  issuedAt = todayIsoDate();
  userResidentId = '';

  readonly subtitle = computed(() => {
    const code = this.apartmentCode();
    const qs = this.quotas();
    const mb = qs.find((q) => q.type === 'MOTORBIKE');
    const car = qs.find((q) => q.type === 'CAR');
    const parts = [`Căn hộ ${code}`];
    if (mb) parts.push(`Xe máy ${mb.used} / ${mb.max}`);
    if (car) parts.push(`Ô tô ${car.used} / ${car.max}`);
    return parts.join(' · ');
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] && this.open() && this.apartmentId()) {
      this.errorMsg.set('');
      this.plateNumber = '';
      this.cardNumber = '';
      this.issuedAt = todayIsoDate();
      this.loading.set(true);
      this.apartmentService.getApartmentResidencies(this.apartmentId(), true).subscribe({
        next: (res) => {
          const list = res.items ?? [];
          this.residencies.set(list);
          this.userResidentId = list[0]?.resident.id ?? '';
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMsg.set(extractApiErrorMessage(err));
        },
      });
    }
  }

  roleText(r: ApartmentResidencyItem): string {
    if (r.role === 'HEAD') return 'Chủ hộ';
    return r.relation ? RESIDENCY_RELATION_LABELS[r.relation] : 'Thành viên';
  }

  submit(): void {
    this.errorMsg.set('');
    if (!this.plateNumber.trim() || !this.cardNumber.trim() || !this.userResidentId) {
      this.errorMsg.set('Vui lòng nhập đầy đủ biển số, số thẻ và người sử dụng.');
      return;
    }

    this.submitting.set(true);
    this.apartmentService
      .createVehicle(this.apartmentId(), {
        type: this.type,
        plateNumber: this.plateNumber.trim().toUpperCase(),
        cardNumber: this.cardNumber.trim().toUpperCase(),
        userResidentId: this.userResidentId,
        issuedAt: this.issuedAt || null,
      })
      .subscribe({
        next: (veh) => {
          this.submitting.set(false);
          this.toast.success(`Đã đăng ký thẻ xe ${veh.cardNumber}.`);
          this.created.emit(veh);
          this.closed.emit();
        },
        error: (err) => {
          this.submitting.set(false);
          this.errorMsg.set(extractApiErrorMessage(err));
        },
      });
  }
}
