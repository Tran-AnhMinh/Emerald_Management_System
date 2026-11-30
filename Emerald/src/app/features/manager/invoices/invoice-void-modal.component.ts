import { Component, OnChanges, SimpleChanges, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  InvoiceDetailResponse,
  VOID_REASON_LABELS,
  VoidReason,
  extractApiErrorMessage,
} from '../../../core/models/api.models-barrel';
import { BillingInvoiceService } from '../../../core/services/billing-invoice.service';
import { ToastService } from '../../../core/services/toast.service';
import { ModalDialogComponent } from '../../../shared/components/modal-dialog.component';

@Component({
  selector: 'app-invoice-void-modal',
  standalone: true,
  imports: [FormsModule, ModalDialogComponent],
  template: `
    <app-modal-dialog
      [open]="open()"
      title="Hủy hóa đơn"
      [subtitle]="invoiceTitle()"
      [maxWidth]="560"
      (closed)="closed.emit()"
    >
      @if (errorMsg()) {
        <div class="nt nt-error">{{ errorMsg() }}</div>
      }

      <div class="nt">
        Hóa đơn hủy không còn tính vào công nợ. Chỉ hủy được hóa đơn chưa thanh toán.
      </div>

      <form (ngSubmit)="submit()" class="form-col">
        <div class="f">
          <span class="lb">Lý do hủy *</span>
          <select class="i" name="reason" [(ngModel)]="reason">
            @for (opt of reasonOptions; track opt.value) {
              <option [value]="opt.value">{{ opt.label }}</option>
            }
          </select>
        </div>

        <div class="f">
          <span class="lb">Ghi chú {{ reason === 'OTHER' ? '*' : '' }}</span>
          <textarea
            class="i"
            rows="2"
            name="note"
            [(ngModel)]="note"
            [placeholder]="reason === 'OTHER' ? 'Bắt buộc nhập lý do cụ thể' : 'Không bắt buộc'"
          ></textarea>
        </div>

        <div class="rw" style="justify-content: flex-end">
          <button type="button" class="bt bg" (click)="closed.emit()">Đóng</button>
          <button type="submit" class="bt bd" [disabled]="submitting()">
            {{ submitting() ? 'Đang hủy...' : 'Hủy hóa đơn' }}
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
export class InvoiceVoidModalComponent implements OnChanges {
  private readonly billingService = inject(BillingInvoiceService);
  private readonly toast = inject(ToastService);

  readonly open = input<boolean>(false);
  readonly invoiceId = input.required<string>();
  readonly invoiceTitle = input<string>('');
  readonly closed = output<void>();
  readonly voided = output<InvoiceDetailResponse>();

  readonly submitting = signal(false);
  readonly errorMsg = signal('');

  reason: VoidReason = 'WRONG_DATA';
  note = '';

  readonly reasonOptions: { value: VoidReason; label: string }[] = [
    { value: 'WRONG_DATA', label: VOID_REASON_LABELS.WRONG_DATA },
    { value: 'WRONG_APARTMENT', label: VOID_REASON_LABELS.WRONG_APARTMENT },
    { value: 'OTHER', label: VOID_REASON_LABELS.OTHER },
  ];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] && this.open()) {
      this.errorMsg.set('');
      this.reason = 'WRONG_DATA';
      this.note = '';
    }
  }

  submit(): void {
    this.errorMsg.set('');
    if (this.reason === 'OTHER' && !this.note.trim()) {
      this.errorMsg.set('Vui lòng nhập ghi chú khi chọn lý do hủy là Khác.');
      return;
    }

    this.submitting.set(true);
    this.billingService
      .voidInvoice(this.invoiceId(), {
        reason: this.reason,
        note: this.note.trim() || null,
      })
      .subscribe({
        next: (updated) => {
          this.submitting.set(false);
          this.toast.success('Đã hủy hóa đơn.');
          this.voided.emit(updated);
          this.closed.emit();
        },
        error: (err) => {
          this.submitting.set(false);
          this.errorMsg.set(extractApiErrorMessage(err));
        },
      });
  }
}
