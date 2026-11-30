import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ResidentInvoiceListResponse,
  extractApiErrorMessage,
  formatDate,
  formatVnd,
} from '../../../core/models/api.models-barrel';
import { AuthService } from '../../../core/services/auth.service';
import { ResidentPortalService } from '../../../core/services/resident-portal.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-resident-invoice-list-page',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, PaginationComponent, StatusBadgeComponent],
  template: `
    <app-page-header
      title="Hóa đơn của tôi"
      [subtitle]="'Căn hộ ' + (auth.currentUser()?.apartmentCode || '')"
    />

    @if (errorMsg()) {
      <div class="nt nt-error">{{ errorMsg() }}</div>
    }

    @if (loading()) {
      <div class="cd"><div class="empty-state">Đang tải danh sách hóa đơn...</div></div>
    } @else if (data(); as d) {
      @if (d.outstanding; as out) {
        <div class="cd" style="gap: 4px">
          <span class="mu">{{ outstandingLabel() }}</span>
          <b style="font-size: 26px">{{ fmtVnd(out.totalAmount) }}</b>
          <div class="rw sp">
            <span class="mu">
              Hạn thanh toán {{ fmtDate(out.earliestDueDate) }} · nộp trực tiếp tại Ban quản lý
            </span>
            @if (out.invoiceId) {
              <a [routerLink]="['/resident/invoices', out.invoiceId]">Xem chi tiết</a>
            }
          </div>
        </div>
      }

      <div class="cd cd-table">
        @if (d.items.length === 0) {
          <div class="empty-state">Chưa có hóa đơn nào.</div>
        } @else {
          <table>
            <thead>
              <tr>
                <th>Kỳ</th>
                <th>Số tiền</th>
                <th>Hạn thanh toán</th>
                <th>Trạng thái</th>
                <th>Ngày thanh toán</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (inv of d.items; track inv.id) {
                <tr>
                  <td>Tháng {{ inv.period.month }}/{{ inv.period.year }}</td>
                  <td>{{ fmtVnd(inv.totalAmount) }}</td>
                  <td>{{ fmtDate(inv.dueDate) }}</td>
                  <td><app-status-badge kind="invoice" [value]="inv.displayStatus" /></td>
                  <td>{{ inv.paidOn ? fmtDate(inv.paidOn) : '—' }}</td>
                  <td>
                    <a [routerLink]="['/resident/invoices', inv.id]">Xem chi tiết</a>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      <app-pagination
        [total]="d.total"
        [pageNumber]="pageNumber()"
        [pageSize]="pageSize"
        [itemCount]="d.items.length"
        unit="hóa đơn"
        (pageChange)="onPageChange($event)"
      />
    }
  `,
})
export class ResidentInvoiceListPageComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly portalService = inject(ResidentPortalService);

  readonly data = signal<ResidentInvoiceListResponse | null>(null);
  readonly pageNumber = signal(1);
  readonly pageSize = 20;
  readonly loading = signal(true);
  readonly errorMsg = signal('');

  readonly fmtVnd = formatVnd;
  readonly fmtDate = formatDate;

  readonly outstandingLabel = computed(() => {
    const d = this.data();
    const out = d?.outstanding;
    if (!out) return '';
    if (out.invoiceCount === 1) {
      const match = d?.items.find((i) => i.id === out.invoiceId);
      if (match) {
        return `Cần thanh toán · hóa đơn tháng ${match.period.month}/${match.period.year}`;
      }
    }
    return `Cần thanh toán · ${out.invoiceCount} hóa đơn`;
  });

  ngOnInit(): void {
    this.load();
  }

  onPageChange(p: number): void {
    this.pageNumber.set(p);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMsg.set('');
    this.portalService
      .getInvoices({
        pageNumber: this.pageNumber(),
        pageSize: this.pageSize,
      })
      .subscribe({
        next: (res) => {
          this.data.set(res);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMsg.set(extractApiErrorMessage(err));
        },
      });
  }
}
