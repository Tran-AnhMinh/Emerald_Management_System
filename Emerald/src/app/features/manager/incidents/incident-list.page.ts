import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  IncidentListItem,
  IncidentStatus,
  IncidentSummaryResponse,
  TowerItem,
  extractApiErrorMessage,
  formatShortDate,
} from '../../../core/models/api.models-barrel';
import { IncidentService } from '../../../core/services/incident.service';
import { TowerService } from '../../../core/services/tower.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatCardComponent } from '../../../shared/components/stat-card.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { IncidentManagerCreateModalComponent } from './incident-manager-create-modal.component';

@Component({
  selector: 'app-incident-list-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    PaginationComponent,
    StatCardComponent,
    StatusBadgeComponent,
    IncidentManagerCreateModalComponent,
  ],
  template: `
    <app-page-header title="Sự cố" [subtitle]="'Yêu cầu của cư dân · ' + total() + ' yêu cầu'">
      <ng-container actions>
        <button type="button" class="bt" (click)="showCreateModal.set(true)">
          + Tạo yêu cầu thay cư dân
        </button>
      </ng-container>
    </app-page-header>

    @if (summary(); as s) {
      <div class="gr">
        <app-stat-card
          compact
          clickable
          [active]="status === 'NEW'"
          label="Mới"
          [value]="s.new ?? s.newCount ?? 0"
          (clicked)="toggleStatusFilter('NEW')"
        />
        <app-stat-card
          compact
          clickable
          [active]="status === 'ACKNOWLEDGED'"
          label="Đã tiếp nhận"
          [value]="s.acknowledged"
          (clicked)="toggleStatusFilter('ACKNOWLEDGED')"
        />
        <app-stat-card
          compact
          clickable
          [active]="status === 'IN_PROGRESS'"
          label="Đang xử lý"
          [value]="s.inProgress"
          (clicked)="toggleStatusFilter('IN_PROGRESS')"
        />
        <app-stat-card
          compact
          clickable
          [active]="status === 'CLOSED'"
          label="Đã đóng"
          [value]="s.closed"
          (clicked)="toggleStatusFilter('CLOSED')"
        />
        <app-stat-card
          compact
          clickable
          [active]="status === 'CANCELLED'"
          label="Đã hủy"
          [value]="s.cancelled"
          (clicked)="toggleStatusFilter('CANCELLED')"
        />
      </div>
    }

    <div class="rw">
      <input
        class="i"
        style="width: 280px"
        placeholder="Tìm theo tiêu đề, khu vực, người báo..."
        [(ngModel)]="q"
        (keyup.enter)="onFilterChange()"
      />
      <select class="i" style="width: 150px" [(ngModel)]="towerId" (ngModelChange)="onFilterChange()">
        <option value="">Tất cả tòa</option>
        @for (tw of towers(); track tw.id) {
          <option [value]="tw.id">{{ tw.name }}</option>
        }
      </select>
      <select class="i" style="width: 170px" [(ngModel)]="status" (ngModelChange)="onFilterChange()">
        <option value="">Mọi trạng thái</option>
        <option value="NEW">Mới</option>
        <option value="ACKNOWLEDGED">Đã tiếp nhận</option>
        <option value="IN_PROGRESS">Đang xử lý</option>
        <option value="CLOSED">Đã đóng</option>
        <option value="CANCELLED">Đã hủy</option>
      </select>
      @if (q || towerId || status) {
        <button type="button" class="bt bg" (click)="clearFilters()">Xóa lọc</button>
      }
    </div>

    @if (errorMsg()) {
      <div class="nt nt-error">{{ errorMsg() }}</div>
    }

    <div class="cd cd-table">
      @if (loading()) {
        <div class="empty-state">Đang tải danh sách sự cố...</div>
      } @else if (items().length === 0) {
        <div class="empty-state">Không tìm thấy yêu cầu sự cố nào.</div>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Yêu cầu</th>
              <th>Khu vực</th>
              <th>Người báo</th>
              <th>Ngày gửi</th>
              <th>Người phụ trách</th>
              <th>Trạng thái</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (inc of items(); track inc.id) {
              <tr class="clickable-row" (click)="goToDetail(inc.id)">
                <td><b>{{ inc.title }}</b></td>
                <td>{{ inc.tower.name }} · {{ inc.area }}</td>
                <td>
                  {{ inc.reporterName }} ({{ inc.reporterApartmentCode }})
                  @if (inc.channel !== 'PORTAL') {
                    <span class="tg x" style="margin-left: 4px">BQL nhập hộ</span>
                  }
                </td>
                <td>{{ fmtShortDate(inc.createdAt) }}</td>
                <td>{{ inc.assigneeName || 'Chưa phân công' }}</td>
                <td>
                  <app-status-badge
                    kind="incident"
                    [value]="inc.status"
                    [extra]="inc.cancelReason"
                  />
                </td>
                <td (click)="$event.stopPropagation()">
                  <a [routerLink]="['/manager/incidents', inc.id]">Xem chi tiết</a>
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

    <app-incident-manager-create-modal
      [open]="showCreateModal()"
      (closed)="showCreateModal.set(false)"
      (created)="onCreated($event.id)"
    />
  `,
})
export class IncidentListPageComponent implements OnInit {
  private readonly incidentService = inject(IncidentService);
  private readonly towerService = inject(TowerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly towers = signal<TowerItem[]>([]);
  readonly summary = signal<IncidentSummaryResponse | null>(null);
  readonly items = signal<IncidentListItem[]>([]);
  readonly total = signal(0);
  readonly pageNumber = signal(1);
  readonly pageSize = 20;
  readonly loading = signal(true);
  readonly errorMsg = signal('');
  readonly showCreateModal = signal(false);

  q = '';
  towerId = '';
  status: IncidentStatus | '' = '';

  readonly fmtShortDate = formatShortDate;

  ngOnInit(): void {
    this.towerService.getTowers().subscribe((list) => this.towers.set(list));
    const qp = this.route.snapshot.queryParamMap;
    const statusParam = qp.get('status') as IncidentStatus | null;
    if (statusParam) {
      this.status = statusParam;
    }
    this.loadAll();
  }

  toggleStatusFilter(st: IncidentStatus): void {
    this.status = this.status === st ? '' : st;
    this.onFilterChange();
  }

  clearFilters(): void {
    this.q = '';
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
    this.incidentService.getIncidentSummary(this.towerId || undefined).subscribe({
      next: (s) => this.summary.set(s),
    });
    this.loadList();
  }

  loadList(): void {
    this.loading.set(true);
    this.errorMsg.set('');
    this.incidentService
      .getIncidents({
        q: this.q.trim() || undefined,
        towerId: this.towerId || undefined,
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

  goToDetail(id: string): void {
    this.router.navigate(['/manager/incidents', id]);
  }

  onCreated(id: string): void {
    this.router.navigate(['/manager/incidents', id]);
  }
}
