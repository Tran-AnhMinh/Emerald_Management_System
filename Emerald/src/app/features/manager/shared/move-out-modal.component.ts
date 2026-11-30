import { Component, OnChanges, SimpleChanges, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ApartmentResidencyItem,
  END_REASON_LABELS,
  EndReason,
  RESIDENCY_RELATION_LABELS,
  ResidencyMoveOutRequest,
  ResidencyRole,
  VEHICLE_TYPE_LABELS,
  VehicleItem,
  VehicleMoveOutAction,
  extractApiErrorMessage,
  generateTemporaryPassword,
  todayIsoDate,
} from '../../../core/models/api.models-barrel';
import { ApartmentService } from '../../../core/services/apartment.service';
import { ResidentService } from '../../../core/services/resident.service';
import { ToastService } from '../../../core/services/toast.service';
import { ModalDialogComponent } from '../../../shared/components/modal-dialog.component';

export interface MoveOutTarget {
  residencyId: string;
  residentId: string;
  fullName: string;
  role: ResidencyRole;
  relationLabel?: string;
  apartmentId: string;
  apartmentCode: string;
}

interface VehicleActionDraft {
  vehicle: VehicleItem;
  action: VehicleMoveOutAction;
  transferToResidentId: string;
}

@Component({
  selector: 'app-move-out-modal',
  standalone: true,
  imports: [FormsModule, ModalDialogComponent],
  template: `
    <app-modal-dialog
      [open]="open()"
      title="Ghi nhận chuyển đi"
      [subtitle]="subtitle()"
      [maxWidth]="640"
      (closed)="closed.emit()"
    >
      @if (errorMsg()) {
        <div class="nt nt-error">{{ errorMsg() }}</div>
      }

      @if (loadingContext()) {
        <div class="empty-state">Đang tải thông tin cư trú và thẻ xe...</div>
      } @else if (target(); as t) {
        <form (ngSubmit)="submit()" class="form-col">
          @if (isHeadWithRemainingMembers()) {
            <div class="nt">
              {{ t.fullName }} là chủ hộ. Chọn chủ hộ mới trước khi ghi nhận chuyển đi.
            </div>

            <div class="f">
              <span class="lb">Chủ hộ mới *</span>
              <select class="i" name="newHeadId" [(ngModel)]="newHeadResidentId" (ngModelChange)="onNewHeadChange()">
                @for (m of remainingMembers(); track m.resident.id) {
                  <option [value]="m.resident.id">
                    {{ m.resident.fullName }} · {{ relationText(m) }}
                  </option>
                }
              </select>
            </div>

            <div class="cd">
              <h2>{{ selectedNewHeadName() }} chưa có tài khoản</h2>
              <p class="mu">Chủ hộ phải có tài khoản đăng nhập. Tạo tài khoản cho chủ hộ mới.</p>
              <div class="gr">
                <div class="f">
                  <span class="lb">Tên đăng nhập *</span>
                  <input
                    class="i"
                    name="newHeadUsername"
                    [(ngModel)]="newHeadUsername"
                    maxlength="20"
                    placeholder="Thường là số điện thoại"
                  />
                </div>
                <div class="f">
                  <span class="lb">Mật khẩu tạm thời *</span>
                  <input
                    class="i"
                    name="newHeadPassword"
                    [(ngModel)]="newHeadPassword"
                  />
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
            </div>
          } @else if (t.role === 'HEAD') {
            <div class="nt">
              Căn hộ không còn thành viên nào khác đang ở. Không cần chọn chủ hộ mới, căn hộ sẽ chuyển sang trạng thái Trống.
            </div>
          }

          <div class="gr">
            <div class="f">
              <span class="lb">Ngày chuyển đi *</span>
              <input class="i" type="date" name="endDate" [(ngModel)]="endDate" required />
            </div>
            <div class="f">
              <span class="lb">Lý do *</span>
              <select class="i" name="endReason" [(ngModel)]="endReason">
                @for (opt of reasonOptions; track opt.value) {
                  <option [value]="opt.value">{{ opt.label }}</option>
                }
              </select>
            </div>
          </div>

          @if (vehicleDrafts().length > 0) {
            <div class="cd">
              <h2>Phương tiện đang dùng thẻ</h2>
              @for (vd of vehicleDrafts(); track vd.vehicle.id; let idx = $index) {
                <div class="veh-row">
                  <label class="rd">
                    <input
                      type="checkbox"
                      [checked]="vd.action === 'REVOKE'"
                      [disabled]="remainingMembers().length === 0"
                      (change)="toggleRevoke(idx, $any($event.target).checked)"
                    />
                    <span>
                      Thu hồi thẻ {{ vd.vehicle.cardNumber }} · {{ vehicleLabel(vd.vehicle.type) }} ({{ vd.vehicle.plateNumber }})
                    </span>
                  </label>

                  @if (remainingMembers().length > 0) {
                    <div class="f">
                      <span class="lb">Hoặc chuyển cho</span>
                      <select
                        class="i"
                        [ngModel]="vd.action === 'TRANSFER' ? vd.transferToResidentId : ''"
                        [ngModelOptions]="{ standalone: true }"
                        (ngModelChange)="setTransferTarget(idx, $event)"
                      >
                        <option value="">Không chuyển (thu hồi thẻ)</option>
                        @for (m of remainingMembers(); track m.resident.id) {
                          <option [value]="m.resident.id">{{ m.resident.fullName }}</option>
                        }
                      </select>
                    </div>
                  }
                </div>
              }
              <p class="mu">Phí gửi xe được tính lại từ kỳ hóa đơn sau.</p>
            </div>
          }

          <p class="mu">
            {{ t.fullName }} không còn được tính là cư dân đang cư trú của căn {{ t.apartmentCode }} sau khi ghi nhận.
          </p>

          <div class="rw" style="justify-content: flex-end">
            <button type="button" class="bt bg" (click)="closed.emit()">Hủy</button>
            <button type="submit" class="bt" [disabled]="submitting()">
              {{ submitting() ? 'Đang xử lý...' : 'Ghi nhận chuyển đi' }}
            </button>
          </div>
        </form>
      }
    </app-modal-dialog>
  `,
  styles: [
    `
      .form-col {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .veh-row {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding-bottom: 8px;
        border-bottom: 1px solid var(--em-row-border);
      }
      .veh-row:last-of-type {
        border-bottom: 0;
        padding-bottom: 0;
      }
    `,
  ],
})
export class MoveOutModalComponent implements OnChanges {
  private readonly apartmentService = inject(ApartmentService);
  private readonly residentService = inject(ResidentService);
  private readonly toast = inject(ToastService);

  readonly open = input<boolean>(false);
  readonly target = input<MoveOutTarget | null>(null);
  readonly closed = output<void>();
  readonly completed = output<void>();

  readonly loadingContext = signal(false);
  readonly submitting = signal(false);
  readonly errorMsg = signal('');

  readonly remainingMembers = signal<ApartmentResidencyItem[]>([]);
  readonly vehicleDrafts = signal<VehicleActionDraft[]>([]);

  endDate = todayIsoDate();
  endReason: EndReason = 'MOVED_OUT';
  newHeadResidentId = '';
  newHeadUsername = '';
  newHeadPassword = '';

  readonly reasonOptions: { value: EndReason; label: string }[] = [
    { value: 'MOVED_OUT', label: END_REASON_LABELS.MOVED_OUT },
    { value: 'MOVED_APARTMENT', label: END_REASON_LABELS.MOVED_APARTMENT },
    { value: 'OTHER', label: END_REASON_LABELS.OTHER },
  ];

  readonly subtitle = computed(() => {
    const t = this.target();
    if (!t) return '';
    const roleLabel = t.role === 'HEAD' ? 'Chủ hộ' : t.relationLabel || 'Thành viên';
    return `${t.fullName} · ${roleLabel} · ${t.apartmentCode}`;
  });

  readonly isHeadWithRemainingMembers = computed(
    () => this.target()?.role === 'HEAD' && this.remainingMembers().length > 0
  );

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['open'] || changes['target']) && this.open() && this.target()) {
      this.initModal(this.target()!);
    }
  }

  private initModal(t: MoveOutTarget): void {
    this.errorMsg.set('');
    this.endDate = todayIsoDate();
    this.endReason = 'MOVED_OUT';
    this.newHeadPassword = generateTemporaryPassword();
    this.loadingContext.set(true);

    this.apartmentService.getApartmentResidencies(t.apartmentId, true).subscribe({
      next: (resResp) => {
        const others = (resResp.items ?? []).filter((r) => r.resident.id !== t.residentId);
        this.remainingMembers.set(others);
        if (others.length > 0) {
          this.newHeadResidentId = others[0].resident.id;
          this.newHeadUsername = others[0].resident.phone || '';
        } else {
          this.newHeadResidentId = '';
          this.newHeadUsername = '';
        }

        this.apartmentService.getApartmentVehicles(t.apartmentId, 'ACTIVE').subscribe({
          next: (vehResp) => {
            const owned = (vehResp.items ?? []).filter((v) => v.user?.id === t.residentId);
            this.vehicleDrafts.set(
              owned.map((v) => ({
                vehicle: v,
                action: 'REVOKE',
                transferToResidentId: '',
              }))
            );
            this.loadingContext.set(false);
          },
          error: (err) => {
            this.loadingContext.set(false);
            this.errorMsg.set(extractApiErrorMessage(err));
          },
        });
      },
      error: (err) => {
        this.loadingContext.set(false);
        this.errorMsg.set(extractApiErrorMessage(err));
      },
    });
  }

  onNewHeadChange(): void {
    const found = this.remainingMembers().find((m) => m.resident.id === this.newHeadResidentId);
    if (found?.resident.phone) {
      this.newHeadUsername = found.resident.phone;
    }
  }

  selectedNewHeadName(): string {
    return (
      this.remainingMembers().find((m) => m.resident.id === this.newHeadResidentId)?.resident
        .fullName || 'Chủ hộ mới'
    );
  }

  relationText(m: ApartmentResidencyItem): string {
    return m.relation ? RESIDENCY_RELATION_LABELS[m.relation] : 'Thành viên';
  }

  vehicleLabel(type: VehicleItem['type']): string {
    return VEHICLE_TYPE_LABELS[type] ?? type;
  }

  randomizePassword(): void {
    this.newHeadPassword = generateTemporaryPassword();
  }

  toggleRevoke(index: number, checked: boolean): void {
    const list = [...this.vehicleDrafts()];
    const item = list[index];
    if (!item) return;
    if (checked || this.remainingMembers().length === 0) {
      list[index] = { ...item, action: 'REVOKE', transferToResidentId: '' };
    } else {
      const firstOther = this.remainingMembers()[0]?.resident.id ?? '';
      list[index] = { ...item, action: 'TRANSFER', transferToResidentId: firstOther };
    }
    this.vehicleDrafts.set(list);
  }

  setTransferTarget(index: number, targetId: string): void {
    const list = [...this.vehicleDrafts()];
    const item = list[index];
    if (!item) return;
    if (!targetId) {
      list[index] = { ...item, action: 'REVOKE', transferToResidentId: '' };
    } else {
      list[index] = { ...item, action: 'TRANSFER', transferToResidentId: targetId };
    }
    this.vehicleDrafts.set(list);
  }

  submit(): void {
    const t = this.target();
    if (!t) return;
    this.errorMsg.set('');

    if (!this.endDate) {
      this.errorMsg.set('Vui lòng chọn ngày chuyển đi.');
      return;
    }

    let newHeadPayload: ResidencyMoveOutRequest['newHead'] = null;
    if (this.isHeadWithRemainingMembers()) {
      if (!this.newHeadResidentId || !this.newHeadUsername.trim() || !this.newHeadPassword) {
        this.errorMsg.set('Vui lòng chọn chủ hộ mới và nhập đầy đủ tên đăng nhập, mật khẩu tạm thời.');
        return;
      }
      newHeadPayload = {
        residentId: this.newHeadResidentId,
        username: this.newHeadUsername.trim(),
        temporaryPassword: this.newHeadPassword,
      };
    }

    const payload: ResidencyMoveOutRequest = {
      endDate: this.endDate,
      endReason: this.endReason,
      newHead: newHeadPayload,
      vehicleActions: this.vehicleDrafts().map((vd) => ({
        vehicleId: vd.vehicle.id,
        action: vd.action,
        transferToResidentId: vd.action === 'TRANSFER' ? vd.transferToResidentId : null,
      })),
    };

    this.submitting.set(true);
    this.residentService.moveOut(t.residencyId, payload).subscribe({
      next: () => {
        this.submitting.set(false);
        this.toast.success(`Đã ghi nhận ${t.fullName} chuyển đi.`);
        this.completed.emit();
        this.closed.emit();
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMsg.set(extractApiErrorMessage(err));
      },
    });
  }
}
