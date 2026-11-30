import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  DashboardResponse,
  extractApiErrorMessage,
  formatMillionVnd,
  formatVnd,
} from '../../../core/models/api.models-barrel';
import { BillingInvoiceService } from '../../../core/services/billing-invoice.service';
import { DashboardService } from '../../../core/services/dashboard.service';
import { ToastService } from '../../../core/services/toast.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatCardComponent } from '../../../shared/components/stat-card.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-manager-dashboard-page',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, StatCardComponent, StatusBadgeComponent],
  template: `
    <app-page-header title="Tổng quan chung cư" [subtitle]="subtitle()">
      <ng-container actions>
        <button type="button" class="bt bg" [disabled]="exporting()" (click)="exportReport()">
          {{ exporting() ? 'Đang xuất...' : 'Xuất báo cáo' }}
        </button>
        <a routerLink="/manager/invoices/generate" class="bt">Tạo hóa đơn tháng</a>
      </ng-container>
    </app-page-header>

    @if (errorMsg()) {
      <div class="nt nt-error">{{ errorMsg() }}</div>
    }

    @if (loading()) {
      <div class="cd"><div class="empty-state">Đang tải dữ liệu tổng quan...</div></div>
    } @else if (data(); as d) {
      <div class="gr">
        <app-stat-card
          label="Căn hộ có người ở"
          [value]="d.occupancy.occupied + ' / ' + d.occupancy.total"
          [subtext]="'Tỷ lệ lấp đầy ' + d.occupancy.rate + '%'"
        />
        <app-stat-card
          label="Đã thu tháng này"
          [value]="fmtMillion(d.collection.collectedAmount)"
          [subtext]="d.collection.rate + '% trên tổng phải thu'"
        />
        <app-stat-card
          label="Công nợ quá hạn"
          [value]="d.overdueApartments + ' căn'"
          [subtext]="d.todo.overdueInvoices + ' hóa đơn quá hạn'"
        />
        <app-stat-card
          label="Sự cố cần xử lý"
          [value]="d.incidents.needHandling"
          [subtext]="newIncidentCount(d) + ' chưa tiếp nhận · ' + d.incidents.inProgress + ' đang xử lý'"
        />
      </div>

      <div class="gr">
        <div class="cd" style="flex: 1">
          <h2>Việc cần xử lý</h2>
          <a
            routerLink="/manager/invoices"
            [queryParams]="{ status: 'PENDING' }"
            class="rw sp todo-row"
          >
            <span>
              Hóa đơn
              @if (d.period) {
                tháng {{ d.period.month }}
              }
              chờ thanh toán
            </span>
            <b>{{ d.todo.pendingInvoices }}</b>
          </a>
          <a
            routerLink="/manager/invoices"
            [queryParams]="{ status: 'OVERDUE' }"
            class="rw sp todo-row"
          >
            <span>Hóa đơn quá hạn cần nhắc</span>
            <b>{{ d.todo.overdueInvoices }}</b>
          </a>
          <a
            routerLink="/manager/incidents"
            [queryParams]="{ status: 'NEW' }"
            class="rw sp todo-row"
          >
            <span>Yêu cầu sự cố chưa tiếp nhận</span>
            <b>{{ d.todo.unacknowledgedIncidents }}</b>
          </a>
        </div>

        <div class="cd" style="flex: 1">
          <div class="rw sp">
            <h2>Sự cố mới</h2>
            <a routerLink="/manager/incidents" class="mu">Xem tất cả</a>
          </div>
          @if (d.latestIncidents.length === 0) {
            <div class="empty-state">Chưa có sự cố nào gần đây.</div>
          } @else {
            @for (inc of d.latestIncidents; track inc.id) {
              <a [routerLink]="['/manager/incidents', inc.id]" class="rw sp incident-row">
                <span>
                  {{ inc.title }}<br />
                  <span class="mu">{{ inc.apartmentCode }} · {{ inc.area }}</span>
                </span>
                <app-status-badge kind="incident" [value]="inc.status" />
              </a>
            }
          }
        </div>
      </div>

      <div class="cd cd-table">
        <div class="rw sp" style="padding: 8px 12px 2px">
          <h2>Hóa đơn gần đây</h2>
          <a routerLink="/manager/invoices" class="mu">Xem tất cả</a>
        </div>
        @if (d.recentInvoices.length === 0) {
          <div class="empty-state">Chưa có hóa đơn nào được phát hành.</div>
        } @else {
          <table>
            <thead>
              <tr>
                <th>Căn hộ</th>
                <th>Cư dân</th>
                <th>Số tiền</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              @for (inv of d.recentInvoices; track inv.id) {
                <tr class="clickable-row" (click)="openInvoice(inv.id)">
                  <td><b>{{ inv.apartmentCode }}</b></td>
                  <td>{{ inv.recipientName }}</td>
                  <td>{{ fmtVnd(inv.totalAmount) }}</td>
                  <td>
                    <app-status-badge kind="invoice" [value]="inv.displayStatus" />
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    }
  `,
  styles: [
    `
      .todo-row,
      .incident-row {
        color: var(--em-text);
        text-decoration: none;
        padding: 4px 6px;
        border-radius: 6px;
      }
      .todo-row:hover,
      .incident-row:hover {
        background: #f7f6f0;
        text-decoration: none;
      }
    `,
  ],
})
export class ManagerDashboardPageComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly billingService = inject(BillingInvoiceService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly data = signal<DashboardResponse | null>(null);
  readonly loading = signal(true);
  readonly exporting = signal(false);
  readonly errorMsg = signal('');

  readonly fmtVnd = formatVnd;
  readonly fmtMillion = formatMillionVnd;

  readonly subtitle = computed(() => {
    const d = this.data();
    if (!d) return '';
    const periodText = d.period ? `Tháng ${d.period.month}/${d.period.year}` : 'Chưa có kỳ phát hành';
    return `${periodText} · ${d.occupancy.total} căn hộ`;
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMsg.set('');
    this.dashboardService.getDashboard().subscribe({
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

  newIncidentCount(d: DashboardResponse): number {
    return d.incidents.new ?? d.incidents.newCount ?? 0;
  }

  openInvoice(id: string): void {
    this.router.navigate(['/manager/invoices', id]);
  }

  exportReport(): void {
    const period = this.data()?.period;
    this.exporting.set(true);
    this.billingService
      .exportInvoices({
        periodId: period?.id,
        format: 'xlsx',
      })
      .subscribe({
        next: () => {
          this.exporting.set(false);
          this.toast.success('Đã tải xuống báo cáo hóa đơn.');
        },
        error: (err) => {
          this.exporting.set(false);
          this.toast.error(extractApiErrorMessage(err));
        },
      });
  }
}
