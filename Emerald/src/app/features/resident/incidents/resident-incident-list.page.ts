import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  IncidentStatus,
  ResidentIncidentListItem,
  extractApiErrorMessage,
  formatShortDate,
} from '../../../core/models/api.models-barrel';
import { AuthService } from '../../../core/services/auth.service';
import { ResidentPortalService } from '../../../core/services/resident-portal.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { ResidentIncidentCreateModalComponent } from '../modals/resident-incident-create-modal.component';

@Component({
  selector: 'app-resident-incident-list-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    PaginationComponent,
    StatusBadgeComponent,
    ResidentIncidentCreateModalComponent,
  ],
  template: `
    <app-page-header
      title="Yêu cầu sự cố"
      [subtitle]="'Căn hộ ' + (auth.currentUser()?.apartmentCode || '')"
    >
      <ng-container actions>
        <button type="button" class="bt" (click)="showCreateModal.set(true)">
          + Gửi yêu cầu mới
        </button>
      </ng-container>
    </app-page-header>

    @if (justCreatedBanner()) {
      <div class="nt nt-success">
        Đã gửi yêu cầu. Ban quản lý sẽ tiếp nhận và cập nhật tiến độ cho bạn.
      </div>
    }

    <div class="rw">
      <select class="i" style="width: 180px" [(ngModel)]="status" (ngModelChange)="onFilterChange()">
        <option value="">Mọi trạng thái</option>
        <option value="NEW">Mới</option>
        <option value="ACKNOWLEDGED">Đã tiếp nhận</option>
        <option value="IN_PROGRESS">Đang xử lý</option>
        <option value="CLOSED">Đã đóng</option>
        <option value="CANCELLED">Đã hủy</option>
      </select>
    </div>

    @if (errorMsg()) {
      <div class="nt nt-error">{{ errorMsg() }}</div>
    }

    <div class="cd cd-table">
      @if (loading()) {
        <div class="empty-state">Đang tải danh sách yêu cầu sự cố...</div>
      } @else if (items().length === 0) {
        <div class="empty-state">Bạn chưa có yêu cầu sự cố nào.</div>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Yêu cầu</th>
              <th>Ngày gửi</th>
              <th>Người phụ trách</th>
              <th>Trạng thái</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (inc of items(); track inc.id) {
              <tr>
                <td><b>{{ inc.title }}</b></td>
                <td>{{ fmtShortDate(inc.createdAt) }}</td>
                <td>{{ inc.assigneeName || 'Chưa phân công' }}</td>
                <td>
                  <app-status-badge
                    kind="incident"
                    [value]="inc.status"
                    [extra]="inc.cancelReason"
                  />
                </td>
                <td>
                  <a [routerLink]="['/resident/incidents', inc.id]">Xem chi tiết</a>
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
      unit="yêu cầu"
      (pageChange)="onPageChange($event)"
    />

    <app-resident-incident-create-modal
      [open]="showCreateModal()"
      (closed)="showCreateModal.set(false)"
      (created)="onCreated()"
    />
  `,
})
export class ResidentIncidentListPageComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly portalService = inject(ResidentPortalService);
  private readonly route = inject(ActivatedRoute);

  readonly items = signal<ResidentIncidentListItem[]>([]);
  readonly total = signal(0);
  readonly pageNumber = signal(1);
  readonly pageSize = 20;
  readonly loading = signal(true);
  readonly errorMsg = signal('');

  readonly showCreateModal = signal(false);
  readonly justCreatedBanner = signal(false);

  status: IncidentStatus | '' = '';

  readonly fmtShortDate = formatShortDate;

  ngOnInit(): void {
    if (this.route.snapshot.queryParamMap.get('created') === '1') {
      this.justCreatedBanner.set(true);
    }
    this.load();
  }

  onFilterChange(): void {
    this.pageNumber.set(1);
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
      .getIncidents({
        status: this.status || undefined,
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

  onCreated(): void {
    this.justCreatedBanner.set(true);
    this.pageNumber.set(1);
    this.load();
  }
}
