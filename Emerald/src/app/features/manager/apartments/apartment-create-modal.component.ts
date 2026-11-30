import { Component, OnChanges, SimpleChanges, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ApartmentDetailResponse,
  TowerItem,
  extractApiErrorMessage,
} from '../../../core/models/api.models-barrel';
import { ApartmentService } from '../../../core/services/apartment.service';
import { TowerService } from '../../../core/services/tower.service';
import { ToastService } from '../../../core/services/toast.service';
import { ModalDialogComponent } from '../../../shared/components/modal-dialog.component';

@Component({
  selector: 'app-apartment-create-modal',
  standalone: true,
  imports: [FormsModule, ModalDialogComponent],
  template: `
    <app-modal-dialog
      [open]="open()"
      title="Thêm căn hộ"
      subtitle="Căn mới có trạng thái Trống cho đến khi thêm chủ hộ"
      [maxWidth]="560"
      (closed)="closed.emit()"
    >
      @if (errorMsg()) {
        <div class="nt nt-error">{{ errorMsg() }}</div>
      }

      <form (ngSubmit)="submit()" class="form-col">
        <div class="gr">
          <div class="f">
            <span class="lb">Tòa *</span>
            <select class="i" name="towerId" [(ngModel)]="towerId" (ngModelChange)="suggestCode()" required>
              @for (tw of towers(); track tw.id) {
                <option [value]="tw.id">{{ tw.name }}</option>
              }
            </select>
          </div>
          <div class="f">
            <span class="lb">Tầng *</span>
            <input
              class="i"
              type="number"
              min="1"
              name="floor"
              [(ngModel)]="floor"
              (ngModelChange)="suggestCode()"
              required
            />
          </div>
        </div>

        <div class="f">
          <span class="lb">Mã căn hộ *</span>
          <input class="i" name="code" [(ngModel)]="code" placeholder="Ví dụ: A-1208" required />
        </div>

        <div class="gr">
          <div class="f">
            <span class="lb">Diện tích (m²) *</span>
            <input
              class="i"
              type="number"
              step="0.1"
              min="1"
              name="areaM2"
              [(ngModel)]="areaM2"
              placeholder="72.5"
              required
            />
          </div>
          <div class="f">
            <span class="lb">Phòng ngủ</span>
            <input class="i" type="number" min="0" name="bedrooms" [(ngModel)]="bedrooms" />
          </div>
          <div class="f">
            <span class="lb">Phòng vệ sinh</span>
            <input class="i" type="number" min="0" name="bathrooms" [(ngModel)]="bathrooms" />
          </div>
        </div>

        <div class="rw" style="justify-content: flex-end">
          <button type="button" class="bt bg" (click)="closed.emit()">Hủy</button>
          <button type="submit" class="bt" [disabled]="submitting()">
            {{ submitting() ? 'Đang thêm...' : 'Thêm căn hộ' }}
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
export class ApartmentCreateModalComponent implements OnChanges {
  private readonly towerService = inject(TowerService);
  private readonly apartmentService = inject(ApartmentService);
  private readonly toast = inject(ToastService);

  readonly open = input<boolean>(false);
  readonly closed = output<void>();
  readonly created = output<ApartmentDetailResponse>();

  readonly towers = signal<TowerItem[]>([]);
  readonly submitting = signal(false);
  readonly errorMsg = signal('');

  towerId = '';
  floor: number | null = 12;
  code = '';
  areaM2: number | null = null;
  bedrooms = 2;
  bathrooms = 2;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] && this.open()) {
      this.errorMsg.set('');
      this.areaM2 = null;
      this.bedrooms = 2;
      this.bathrooms = 2;
      this.towerService.getTowers().subscribe((list) => {
        this.towers.set(list);
        if (list.length > 0 && !this.towerId) {
          this.towerId = list[0].id;
        }
        this.suggestCode();
      });
    }
  }

  suggestCode(): void {
    const tw = this.towers().find((t) => t.id === this.towerId);
    if (tw && this.floor) {
      const fl = String(this.floor).padStart(2, '0');
      if (!this.code || /^[A-Z]-\d{2}01$/.test(this.code)) {
        this.code = `${tw.code}-${fl}01`;
      }
    }
  }

  submit(): void {
    this.errorMsg.set('');
    if (!this.towerId || !this.code.trim() || !this.floor || !this.areaM2 || this.areaM2 <= 0) {
      this.errorMsg.set('Vui lòng nhập đầy đủ Tòa, Tầng, Mã căn hộ và Diện tích lớn hơn 0.');
      return;
    }

    this.submitting.set(true);
    this.apartmentService
      .createApartment({
        towerId: this.towerId,
        code: this.code.trim().toUpperCase(),
        floor: Number(this.floor),
        areaM2: Number(this.areaM2),
        bedrooms: Number(this.bedrooms || 0),
        bathrooms: Number(this.bathrooms || 0),
      })
      .subscribe({
        next: (apt) => {
          this.submitting.set(false);
          this.toast.success(`Đã thêm căn hộ ${apt.code}.`);
          this.created.emit(apt);
          this.closed.emit();
        },
        error: (err) => {
          this.submitting.set(false);
          this.errorMsg.set(extractApiErrorMessage(err));
        },
      });
  }
}
