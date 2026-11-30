import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  InvoiceDetailResponse,
  VOID_REASON_LABELS,
  extractApiErrorMessage,
  formatDate,
  formatDateTime,
  formatVnd,
  todayIsoDate,
} from '../../../core/models/api.models-barrel';
import { BillingInvoiceService } from '../../../core/services/billing-invoice.service';
import { ToastService } from '../../../core/services/toast.service';
import { InvoiceItemsTableComponent } from '../../../shared/components/invoice-items-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { InvoiceVoidModalComponent } from './invoice-void-modal.component';

@Component({
  selector: 'app-invoice-detail-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    StatusBadgeComponent,
    InvoiceItemsTableComponent,
    InvoiceVoidModalComponent,
  ],
  template: `
    @if (errorMsg()) {
      <div class="nt nt-error">{{ errorMsg() }}</div>
    }

    @if (loading() && !invoice()) {
      <div class="cd"><div class="empty-state">Đang tải chi tiết hóa đơn...</div></div>
    } @else if (invoice(); as inv) {
      <app-page-header
        [title]="pageTitle()"
        backLink="/manager/invoices"
        backLabel="Danh sách hóa đơn"
      >
        <app-status-badge badge kind="invoice" [value]="inv.displayStatus" />
        <ng-container actions>
          @if (inv.status !== 'VOID') {
            <button
              type="button"
              class="bt bg"
              [disabled]="printing()"
              (click)="printDoc('invoice')"
            >
              In hóa đơn
            </button>
          }
          @if (inv.status === 'PAID') {
            <button
              type="button"
              class="bt bg"
              [disabled]="printing()"
              (click)="printDoc('receipt')"
            >
              In biên lai
            </button>
          }
          @if (inv.status === 'PENDING') {
            <button type="button" class="bt bd" (click)="showVoidModal.set(true)">
              Hủy hóa đơn
            </button>
          }
        </ng-container>
      </app-page-header>

      <div class="gr" style="align-items: flex-start">
        <div style="flex: 1; display: flex; flex-direction: column; gap: 14px">
          <div class="cd">
            <div class="gr">
              <div class="f">
                <span class="lb">Căn hộ</span>
                <a [routerLink]="['/manager/apartments', inv.apartment.id]">
                  <b>{{ inv.apartment.code }}</b> · {{ inv.apartment.towerName }}
                </a>
              </div>
              <div class="f">
                <span class="lb">Chủ hộ (người nhận)</span>
                <span>{{ inv.recipient?.fullName || '—' }}</span>
              </div>
              <div class="f">
                <span class="lb">Hạn thanh toán</span>
                <span>{{ fmtDate(inv.dueDate) }}</span>
              </div>
            </div>
          </div>

          <app-invoice-items-table [items]="inv.items" [totalAmount]="inv.totalAmount" />

          @if (inv.status === 'PAID' && inv.payment; as p) {
            <div class="cd">
              <h2>Thông tin thanh toán</h2>
              <div class="gr">
                <div class="f">
                  <span class="lb">Ngày thu</span>
                  <span>{{ fmtDate(p.paidOn) }}</span>
                </div>
                <div class="f">
                  <span class="lb">Người ghi nhận</span>
                  <span>{{ p.receivedBy || '—' }}</span>
                </div>
                <div class="f">
                  <span class="lb">Ghi chú</span>
                  <span>{{ p.note || '—' }}</span>
                </div>
              </div>
            </div>
          }

          @if (inv.status === 'VOID' && inv.void; as v) {
            <div class="cd cd-danger">
              <h2>Thông tin hủy hóa đơn</h2>
              <div class="gr">
                <div class="f">
                  <span class="lb">Lý do hủy</span>
                  <span>{{ voidReasonLabel(v.reason) }}</span>
                </div>
                <div class="f">
                  <span class="lb">Người hủy</span>
                  <span>{{ v.voidedBy || '—' }}</span>
                </div>
                <div class="f">
                  <span class="lb">Thời điểm hủy</span>
                  <span>{{ fmtDateTime(v.voidedAt) }}</span>
                </div>
              </div>
              @if (v.note) {
                <div class="f">
                  <span class="lb">Ghi chú</span>
                  <span>{{ v.note }}</span>
                </div>
              }
            </div>
          }
        </div>

        @if (inv.status === 'PENDING') {
          <div class="cd" style="width: 340px; flex: none">
            <h2>Ghi nhận thanh toán</h2>
            <div class="f">
              <span class="lb">Số tiền thu</span>
              <span style="font-size: 20px; font-weight: 600">{{ fmtVnd(inv.totalAmount) }}</span>
              <span class="mu">Tính tự động theo tổng hóa đơn</span>
            </div>
            <div class="f">
              <span class="lb">Ngày thu *</span>
              <input class="i" type="date" [(ngModel)]="paidOn" required />
            </div>
            <div class="f">
              <span class="lb">Hình thức</span>
              <span>Tiền mặt</span>
            </div>
            <div class="f">
              <span class="lb">Ghi chú</span>
              <input class="i" [(ngModel)]="note" placeholder="Không bắt buộc" />
            </div>
            <button
              type="button"
              class="bt"
              [disabled]="paying()"
              (click)="recordPaymentAndPrint()"
            >
              {{ paying() ? 'Đang ghi nhận...' : 'Ghi nhận và in biên lai' }}
            </button>
            <div class="nt">
              Cư dân thanh toán đủ cả hóa đơn, không thu từng phần. Hóa đơn đã phát hành không sửa trực tiếp: nếu sai, hủy hóa đơn (bắt buộc nhập lý do) rồi phát hành lại.
            </div>
          </div>
        }
      </div>

      <app-invoice-void-modal
        [open]="showVoidModal()"
        [invoiceId]="inv.id"
        [invoiceTitle]="pageTitle()"
        (closed)="showVoidModal.set(false)"
        (voided)="invoice.set($event)"
      />
    }
  `,
})
export class InvoiceDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly billingService = inject(BillingInvoiceService);
  private readonly toast = inject(ToastService);

  readonly invoiceId = signal('');
  readonly invoice = signal<InvoiceDetailResponse | null>(null);
  readonly loading = signal(true);
  readonly paying = signal(false);
  readonly printing = signal(false);
  readonly showVoidModal = signal(false);
  readonly errorMsg = signal('');

  paidOn = todayIsoDate();
  note = '';

  readonly fmtVnd = formatVnd;
  readonly fmtDate = formatDate;
  readonly fmtDateTime = formatDateTime;

  readonly pageTitle = computed(() => {
    const inv = this.invoice();
    if (!inv) return 'Chi tiết hóa đơn';
    return `Hóa đơn tháng ${inv.period.month}/${inv.period.year} · ${inv.apartment.code}`;
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id') || '';
      this.invoiceId.set(id);
      if (id) {
        this.load();
      }
    });
  }

  load(): void {
    const id = this.invoiceId();
    if (!id) return;
    this.loading.set(true);
    this.errorMsg.set('');
    this.billingService.getInvoiceDetail(id).subscribe({
      next: (res) => {
        this.invoice.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(extractApiErrorMessage(err));
      },
    });
  }

  voidReasonLabel(r: NonNullable<InvoiceDetailResponse['void']>['reason']): string {
    return VOID_REASON_LABELS[r] ?? r;
  }

  recordPaymentAndPrint(): void {
    const inv = this.invoice();
    if (!inv || !this.paidOn) return;
    this.paying.set(true);
    this.errorMsg.set('');

    this.billingService
      .payInvoice(inv.id, {
        paidOn: this.paidOn,
        note: this.note.trim() || null,
      })
      .subscribe({
        next: (updated) => {
          this.paying.set(false);
          this.invoice.set(updated);
          this.toast.success('Đã ghi nhận thanh toán thành công.');
          this.printDoc('receipt');
        },
        error: (err) => {
          this.paying.set(false);
          this.errorMsg.set(extractApiErrorMessage(err));
        },
      });
  }

  printDoc(type: 'invoice' | 'receipt'): void {
    const inv = this.invoice();
    if (!inv) return;
    const prefix = type === 'receipt' ? 'bien-lai' : 'hoa-don';
    const filename = `${prefix}-${inv.period.year}-${inv.period.month}-${inv.apartment.code}.pdf`;

    this.printing.set(true);
    this.billingService.openOrDownloadPdf(inv.id, type, filename).subscribe({
      next: () => {
        this.printing.set(false);
      },
      error: (err) => {
        this.printing.set(false);
        this.toast.error(extractApiErrorMessage(err));
      },
    });
  }
}
