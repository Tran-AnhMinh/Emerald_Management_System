import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  ResidentInvoiceDetailResponse,
  extractApiErrorMessage,
  formatDate,
} from '../../../core/models/api.models-barrel';
import { ResidentPortalService } from '../../../core/services/resident-portal.service';
import { InvoiceItemsTableComponent } from '../../../shared/components/invoice-items-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-resident-invoice-detail-page',
  standalone: true,
  imports: [PageHeaderComponent, StatusBadgeComponent, InvoiceItemsTableComponent],
  template: `
    @if (errorMsg()) {
      <div class="nt nt-error">{{ errorMsg() }}</div>
    }

    @if (loading()) {
      <div class="cd"><div class="empty-state">Đang tải chi tiết hóa đơn...</div></div>
    } @else if (invoice(); as inv) {
      <app-page-header
        [title]="title()"
        backLink="/resident/invoices"
        backLabel="Hóa đơn của tôi"
      >
        <app-status-badge badge kind="invoice" [value]="inv.displayStatus" />
      </app-page-header>

      <div class="cd">
        <div class="gr">
          <div class="f">
            <span class="lb">Căn hộ</span>
            <span><b>{{ inv.apartment.code }}</b> · {{ inv.apartment.towerName }} ({{ inv.areaM2 }} m²)</span>
          </div>
          <div class="f">
            <span class="lb">Ngày phát hành</span>
            <span>{{ fmtDate(inv.issuedAt) }}</span>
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
              <span class="lb">Ngày nộp</span>
              <span>{{ fmtDate(p.paidOn) }}</span>
            </div>
            <div class="f">
              <span class="lb">Ghi chú</span>
              <span>{{ p.note || 'Đã thanh toán đầy đủ tại Ban quản lý' }}</span>
            </div>
          </div>
        </div>
      } @else {
        <div class="nt">
          Vui lòng nộp tiền mặt trực tiếp tại văn phòng Ban quản lý trước hạn thanh toán {{ fmtDate(inv.dueDate) }}.
        </div>
      }
    }
  `,
})
export class ResidentInvoiceDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly portalService = inject(ResidentPortalService);

  readonly invoice = signal<ResidentInvoiceDetailResponse | null>(null);
  readonly loading = signal(true);
  readonly errorMsg = signal('');

  readonly fmtDate = formatDate;

  readonly title = computed(() => {
    const inv = this.invoice();
    if (!inv) return 'Chi tiết hóa đơn';
    return `Hóa đơn tháng ${inv.period.month}/${inv.period.year} · ${inv.apartment.code}`;
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.loading.set(true);
        this.errorMsg.set('');
        this.portalService.getInvoiceDetail(id).subscribe({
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
    });
  }
}
