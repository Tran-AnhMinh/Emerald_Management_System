import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  InvoiceDisplayStatus,
  InvoiceListItem,
  InvoiceSummaryResponse,
  TowerItem,
  extractApiErrorMessage,
  formatDate,
  formatVnd,
  todayIsoDate,
} from '../../../core/models/api.models-barrel';
import { BillingInvoiceService } from '../../../core/services/billing-invoice.service';
import { TowerService } from '../../../core/services/tower.service';
import { ToastService } from '../../../core/services/toast.service';
import { ModalDialogComponent } from '../../../shared/components/modal-dialog.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatCardComponent } from '../../../shared/components/stat-card.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-invoice-list-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    PaginationComponent,
    StatCardComponent,
    StatusBadgeComponent,
    ModalDialogComponent,
  ],
  template: `
    <app-page-header title="Hóa đơn" [subtitle]="subtitle()">
      <ng-container actions>
        <button type="button" class="bt bg" [disabled]="exporting()" (click)="exportList()">
          {{ exporting() ? 'Đang xuất...' : 'Xuất danh sách' }}
        </button>
        <a routerLink="/manager/invoices/generate" class="bt">Tạo hóa đơn tháng</a>
      </ng-container>
    </app-page-header>

    @if (summary(); as s) {
      <div class="gr">
        <app-stat-card
          compact
          clickable
          [active]="status === ''"
          label="Tổng hóa đơn"
          [value]="s.total"
          (clicked)="quickFilterStatus('')"
        />
        <app-stat-card
          compact
          clickable
          [active]="status === 'PAID'"
          label="Đã thanh toán"
          [value]="s.paid"
          (clicked)="quickFilterStatus('PAID')"
        />
        <app-stat-card
          compact
          clickable
          [active]="status === 'PENDING'"
          label="Chờ thanh toán"
          [value]="s.pending"
          (clicked)="quickFilterStatus('PENDING')"
        />
        <app-stat-card
          compact
          clickable
          [active]="status === 'OVERDUE'"
          label="Quá hạn"
          [value]="s.overdue"
          (clicked)="quickFilterStatus('OVERDUE')"
        />
      </div>
    }

    <div class="rw">
      <input
        class="i"
        style="width: 240px"
        placeholder="Tìm mã căn, tên chủ hộ..."
        [(ngModel)]="q"
        (keyup.enter)="onFilterChange()"
      />
      <input
        class="i"
        type="month"
        style="width: 165px"
        [(ngModel)]="monthFilter"
        (ngModelChange)="onFilterChange()"
        aria-label="Kỳ tháng"
      />
      <select class="i" style="width: 150px" [(ngModel)]="towerId" (ngModelChange)="onFilterChange()">
        <option value="">Tất cả tòa</option>
        @for (tw of towers(); track tw.id) {
          <option [value]="tw.id">{{ tw.name }}</option>
        }
      </select>
      <select class="i" style="width: 170px" [(ngModel)]="status" (ngModelChange)="onFilterChange()">
        <option value="">Mọi trạng thái</option>
        <option value="PENDING">Chờ thanh toán</option>
        <option value="PAID">Đã thanh toán</option>
        <option value="OVERDUE">Quá hạn</option>
        <option value="VOID">Đã hủy</option>
      </select>
      @if (monthFilter || towerId || status || q) {
        <button type="button" class="bt bg" (click)="clearFilters()">Xóa lọc</button>
      }
    </div>

    @if (errorMsg()) {
      <div class="nt nt-error">{{ errorMsg() }}</div>
    }

    <div class="cd cd-table">
      @if (loading()) {
        <div class="empty-state">Đang tải danh sách hóa đơn...</div>
      } @else if (items().length === 0) {
        <div class="empty-state">Không có hóa đơn nào phù hợp với bộ lọc.</div>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Căn hộ</th>
              <th>Chủ hộ</th>
              <th>Kỳ</th>
              <th>Số tiền</th>
              <th>Hạn thanh toán</th>
              <th>Trạng thái</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (inv of items(); track inv.id) {
              <tr class="clickable-row" (click)="goToDetail(inv.id)">
                <td><b>{{ inv.apartment.code }}</b></td>
                <td>{{ inv.recipientName }}</td>
                <td>Tháng {{ inv.period.month }}/{{ inv.period.year }}</td>
                <td>{{ fmtVnd(inv.totalAmount) }}</td>
                <td>{{ fmtDate(inv.dueDate) }}</td>
                <td><app-status-badge kind="invoice" [value]="inv.displayStatus" /></td>
                <td (click)="$event.stopPropagation()">
                  <a [routerLink]="['/manager/invoices', inv.id]">Xem chi tiết</a>
                  @if (inv.status === 'PENDING') {
                    ·
                    <button type="button" class="link-action" (click)="openQuickPay(inv)">
                      Ghi nhận thanh toán
                    </button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>

    <app-pagination
      [total]="total()"
      [pageNumber]="pageNumber()"
      [pageSize]="pageSize"
      [itemCount]="items().length"
      unit="hóa đơn"
      (pageChange)="onPageChange($event)"
    />

    <!-- QUICK PAY MODAL -->
    <app-modal-dialog
      [open]="!!payingInvoice()"
      title="Ghi nhận thanh toán"
      [subtitle]="
        payingInvoice()
          ? 'Hóa đơn tháng ' +
            payingInvoice()!.period.month +
            '/' +
            payingInvoice()!.period.year +
            ' · ' +
            payingInvoice()!.apartment.code
          : ''
      "
      [maxWidth]="440"
      (closed)="payingInvoice.set(null)"
    >
      @if (payingInvoice(); as inv) {
        <div class="f">
          <span class="lb">Số tiền thu</span>
          <b style="font-size: 20px">{{ fmtVnd(inv.totalAmount) }}</b>
          <span class="mu">Cư dân nộp đủ toàn bộ hóa đơn bằng tiền mặt</span>
        </div>
        <div class="f">
          <span class="lb">Ngày thu *</span>
          <input class="i" type="date" [(ngModel)]="paidOn" />
        </div>
        <div class="f">
          <span class="lb">Ghi chú</span>
          <input class="i" [(ngModel)]="payNote" placeholder="Ví dụ: Nộp tại văn phòng Ban quản lý" />
        </div>
        <div class="rw" style="justify-content: flex-end">
          <button type="button" class="bt bg" (click)="payingInvoice.set(null)">Hủy</button>
          <button type="button" class="bt" [disabled]="payingBusy()" (click)="confirmQuickPay()">
            {{ payingBusy() ? 'Đang lưu...' : 'Ghi nhận thanh toán' }}
          </button>
        </div>
      }
    </app-modal-dialog>
  `,
})
export class InvoiceListPageComponent implements OnInit {
  private readonly billingService = inject(BillingInvoiceService);
  private readonly towerService = inject(TowerService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly towers = signal<TowerItem[]>([]);
  readonly summary = signal<InvoiceSummaryResponse | null>(null);
  readonly items = signal<InvoiceListItem[]>([]);
  readonly total = signal(0);
  readonly pageNumber = signal(1);
  readonly pageSize = 20;
  readonly loading = signal(true);
  readonly exporting = signal(false);
  readonly errorMsg = signal('');

  readonly payingInvoice = signal<InvoiceListItem | null>(null);
  readonly payingBusy = signal(false);
  paidOn = todayIsoDate();
  payNote = '';

  q = '';
  monthFilter = '';
  towerId = '';
  status: InvoiceDisplayStatus | '' = '';

  readonly fmtVnd = formatVnd;
  readonly fmtDate = formatDate;

  readonly subtitle = computed(() => {
    if (this.monthFilter) {
      const [y, m] = this.monthFilter.split('-');
      return `Tháng ${Number(m)}/${y} · ${this.total()} hóa đơn`;
    }
    return `Tất cả các kỳ · ${this.total()} hóa đơn`;
  });

  ngOnInit(): void {
    this.towerService.getTowers().subscribe((list) => this.towers.set(list));
    const qp = this.route.snapshot.queryParamMap;
    const statusParam = qp.get('status') as InvoiceDisplayStatus | null;
    if (statusParam) {
      this.status = statusParam;
    }
    this.loadAll();
  }

  private parsedYearMonth(): { year?: number; month?: number } {
    if (!this.monthFilter) return {};
    const [y, m] = this.monthFilter.split('-').map(Number);
    return y && m ? { year: y, month: m } : {};
  }

  quickFilterStatus(st: InvoiceDisplayStatus | ''): void {
    this.status = st;
    this.onFilterChange();
  }

  clearFilters(): void {
    this.q = '';
    this.monthFilter = '';
    this.towerId = '';
    this.status = '';
    this.onFilterChange();
  }

  onFilterChange(): void {
    this.pageNumber.set(1);
    this.loadAll();
  }

  onPageChange(p: number): void {
    this.pageNumber.set(p);
    this.loadList();
  }

  loadAll(): void {
    const ym = this.parsedYearMonth();
    this.billingService
      .getInvoiceSummary({
        ...ym,
        towerId: this.towerId || undefined,
      })
      .subscribe({
        next: (s) => this.summary.set(s),
      });
    this.loadList();
  }

  loadList(): void {
    this.loading.set(true);
    this.errorMsg.set('');
    const ym = this.parsedYearMonth();
    this.billingService
      .getInvoices({
        ...ym,
        towerId: this.towerId || undefined,
        status: this.status || undefined,
        q: this.q.trim() || undefined,
        pageNumber: this.pageNumber(),
        pageSize: this.pageSize,
      })
      .subscribe({
        next: (res) => {
          this.items.set(res.items ?? []);
          this.total.set(res.total ?? 0);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMsg.set(extractApiErrorMessage(err));
        },
      });
  }

  goToDetail(id: string): void {
    this.router.navigate(['/manager/invoices', id]);
  }

  openQuickPay(inv: InvoiceListItem): void {
    this.paidOn = todayIsoDate();
    this.payNote = '';
    this.payingInvoice.set(inv);
  }

  confirmQuickPay(): void {
    const inv = this.payingInvoice();
    if (!inv || !this.paidOn) return;
    this.payingBusy.set(true);
    this.billingService
      .payInvoice(inv.id, {
        paidOn: this.paidOn,
        note: this.payNote.trim() || null,
      })
      .subscribe({
        next: () => {
          this.payingBusy.set(false);
          this.payingInvoice.set(null);
          this.toast.success(`Đã ghi nhận thanh toán cho căn ${inv.apartment.code}.`);
          this.loadAll();
        },
        error: (err) => {
          this.payingBusy.set(false);
          this.toast.error(extractApiErrorMessage(err));
        },
      });
  }

  exportList(): void {
    const ym = this.parsedYearMonth();
    this.exporting.set(true);
    this.billingService
      .exportInvoices({
        ...ym,
        towerId: this.towerId || undefined,
        status: this.status || undefined,
        q: this.q.trim() || undefined,
        format: 'xlsx',
      })
      .subscribe({
        next: () => {
          this.exporting.set(false);
          this.toast.success('Đã xuất danh sách hóa đơn.');
        },
        error: (err) => {
          this.exporting.set(false);
          this.toast.error(extractApiErrorMessage(err));
        },
      });
  }
}
