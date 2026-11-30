import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  ResidentHomeResponse,
  extractApiErrorMessage,
  formatDate,
  formatVnd,
} from '../../../core/models/api.models-barrel';
import { ResidentPortalService } from '../../../core/services/resident-portal.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { ResidentIncidentCreateModalComponent } from '../modals/resident-incident-create-modal.component';

@Component({
  selector: 'app-resident-home-page',
  standalone: true,
  imports: [
    RouterLink,
    PageHeaderComponent,
    StatusBadgeComponent,
    ResidentIncidentCreateModalComponent,
  ],
  template: `
    @if (errorMsg()) {
      <div class="nt nt-error">{{ errorMsg() }}</div>
    }

    @if (loading()) {
      <div class="cd"><div class="empty-state">Đang tải trang chủ...</div></div>
    } @else if (home(); as h) {
      <app-page-header
        [title]="'Xin chào, ' + h.resident.fullName"
        [subtitle]="'Căn hộ ' + h.apartment.code + ' · ' + h.apartment.towerName"
      />

      <div class="gr">
        <div class="cd" style="flex: 1">
          @if (h.currentInvoice; as cur) {
            <div class="rw sp">
              <h2>Hóa đơn tháng {{ cur.period.month }}/{{ cur.period.year }}</h2>
              <app-status-badge kind="invoice" [value]="cur.displayStatus" />
            </div>
            <b style="font-size: 26px">{{ fmtVnd(cur.totalAmount) }}</b>
            <span class="mu">Hạn thanh toán {{ fmtDate(cur.dueDate) }}</span>
            <span class="mu">Nộp tiền trực tiếp tại Ban quản lý.</span>
            <a [routerLink]="['/resident/invoices', cur.id]">Xem chi tiết</a>
          } @else {
            <h2>Hóa đơn hiện tại</h2>
            <p class="mu">Căn hộ của bạn hiện chưa có hóa đơn nào cần thanh toán.</p>
          }
        </div>

        <div class="cd" style="flex: 1">
          <div class="rw sp">
            <h2>Yêu cầu sự cố</h2>
            <a routerLink="/resident/incidents" class="mu">Xem tất cả</a>
          </div>
          @if (h.openIncidents.length === 0) {
            <p class="mu">Không có yêu cầu sự cố nào đang mở.</p>
          } @else {
            @for (inc of h.openIncidents; track inc.id) {
              <a [routerLink]="['/resident/incidents', inc.id]" class="rw sp open-inc-row">
                <span>{{ inc.title }}</span>
                <app-status-badge kind="incident" [value]="inc.status" />
              </a>
            }
          }
          <button
            type="button"
            class="bt"
            style="align-self: flex-start; margin-top: auto"
            (click)="showIncidentModal.set(true)"
          >
            Gửi yêu cầu mới
          </button>
        </div>
      </div>

      <h2>Lịch sử hóa đơn</h2>
      <div class="cd cd-table">
        @if (h.recentInvoices.length === 0) {
          <div class="empty-state">Chưa có lịch sử hóa đơn.</div>
        } @else {
          <table>
            <thead>
              <tr>
                <th>Kỳ</th>
                <th>Số tiền</th>
                <th>Hạn thanh toán</th>
                <th>Trạng thái</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (inv of h.recentInvoices; track inv.id) {
                <tr>
                  <td>Tháng {{ inv.period.month }}/{{ inv.period.year }}</td>
                  <td>{{ fmtVnd(inv.totalAmount) }}</td>
                  <td>{{ fmtDate(inv.dueDate) }}</td>
                  <td><app-status-badge kind="invoice" [value]="inv.displayStatus" /></td>
                  <td>
                    <a [routerLink]="['/resident/invoices', inv.id]">Xem chi tiết</a>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      <app-resident-incident-create-modal
        [open]="showIncidentModal()"
        (closed)="showIncidentModal.set(false)"
        (created)="onIncidentCreated()"
      />
    }
  `,
  styles: [
    `
      .open-inc-row {
        color: var(--em-text);
        text-decoration: none;
        padding: 4px 6px;
        border-radius: 6px;
      }
      .open-inc-row:hover {
        background: #f7f6f0;
      }
    `,
  ],
})
export class ResidentHomePageComponent implements OnInit {
  private readonly portalService = inject(ResidentPortalService);
  private readonly router = inject(Router);

  readonly home = signal<ResidentHomeResponse | null>(null);
  readonly loading = signal(true);
  readonly errorMsg = signal('');
  readonly showIncidentModal = signal(false);

  readonly fmtVnd = formatVnd;
  readonly fmtDate = formatDate;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMsg.set('');
    this.portalService.getHome().subscribe({
      next: (res) => {
        this.home.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(extractApiErrorMessage(err));
      },
    });
  }

  onIncidentCreated(): void {
    this.router.navigate(['/resident/incidents'], {
      queryParams: { created: '1' },
    });
  }
}
