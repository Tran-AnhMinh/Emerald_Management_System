import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  ResidentListItem,
  TowerItem,
  extractApiErrorMessage,
  formatRoleOrRelation,
} from '../../../core/models/api.models-barrel';
import { ResidentService } from '../../../core/services/resident.service';
import { TowerService } from '../../../core/services/tower.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { ResidentHeadCreateModalComponent } from './resident-head-create-modal.component';

@Component({
  selector: 'app-resident-list-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    PaginationComponent,
    StatusBadgeComponent,
    ResidentHeadCreateModalComponent,
  ],
  template: `
    <app-page-header
      title="Cư dân"
      [subtitle]="total() + (residing ? ' cư dân đang cư trú' : ' hồ sơ cư dân')"
    >
      <ng-container actions>
        <button type="button" class="bt" (click)="showAddHeadModal.set(true)">+ Thêm chủ hộ</button>
      </ng-container>
    </app-page-header>

    <div class="rw sp">
      <div class="rw">
        <button
          type="button"
          class="bt"
          [class.bg]="!residing"
          (click)="setResiding(true)"
        >
          Đang cư trú
        </button>
        <button
          type="button"
          class="bt"
          [class.bg]="residing"
          (click)="setResiding(false)"
        >
          Tất cả (gồm đã chuyển đi)
        </button>

        <select class="i" style="width: 155px" [(ngModel)]="towerId" (ngModelChange)="onFilterChange()">
          <option value="">Tất cả tòa</option>
          @for (tw of towers(); track tw.id) {
            <option [value]="tw.id">{{ tw.name }}</option>
          }
        </select>
      </div>

      <div class="rw">
        <input
          class="i"
          style="width: 260px"
          placeholder="Tìm theo tên, số điện thoại"
          [(ngModel)]="q"
          (keyup.enter)="onFilterChange()"
        />
        <button type="button" class="bt bg" (click)="onFilterChange()">Tìm</button>
      </div>
    </div>

    @if (errorMsg()) {
      <div class="nt nt-error">{{ errorMsg() }}</div>
    }

    <div class="cd cd-table">
      @if (loading()) {
        <div class="empty-state">Đang tải danh sách cư dân...</div>
      } @else if (items().length === 0) {
        <div class="empty-state">Không tìm thấy cư dân nào.</div>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Họ tên</th>
              <th>Căn hộ</th>
              <th>Quan hệ với chủ hộ</th>
              <th>Điện thoại</th>
              <th>Tài khoản</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (r of items(); track r.id) {
              <tr class="clickable-row" (click)="goToDetail(r.id)">
                <td>
                  @if (r.role === 'HEAD') {
                    <b>{{ r.fullName }}</b>
                  } @else {
                    {{ r.fullName }}
                  }
                </td>
                <td>
                  @if (r.apartment) {
                    <a
                      [routerLink]="['/manager/apartments', r.apartment.id]"
                      (click)="$event.stopPropagation()"
                    >
                      {{ r.apartment.code }}
                    </a>
                  } @else {
                    <span class="mu">Đã chuyển đi</span>
                  }
                </td>
                <td>
                  <app-status-badge
                    kind="role"
                    [value]="r.role"
                    [extra]="fmtRole(r.role, r.relation)"
                  />
                </td>
                <td>{{ r.phone || '—' }}</td>
                <td>
                  <app-status-badge kind="account" [value]="r.accountStatus" />
                </td>
                <td (click)="$event.stopPropagation()">
                  <a [routerLink]="['/manager/residents', r.id]">Xem hồ sơ</a>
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
      unit="cư dân"
      (pageChange)="onPageChange($event)"
    />

    <app-resident-head-create-modal
      [open]="showAddHeadModal()"
      (closed)="showAddHeadModal.set(false)"
      (created)="onHeadCreated($event.residentId)"
    />
  `,
})
export class ResidentListPageComponent implements OnInit {
  private readonly residentService = inject(ResidentService);
  private readonly towerService = inject(TowerService);
  private readonly router = inject(Router);

  readonly towers = signal<TowerItem[]>([]);
  readonly items = signal<ResidentListItem[]>([]);
  readonly total = signal(0);
  readonly pageNumber = signal(1);
  readonly pageSize = 20;
  readonly loading = signal(true);
  readonly errorMsg = signal('');
  readonly showAddHeadModal = signal(false);

  q = '';
  towerId = '';
  residing = true;

  readonly fmtRole = formatRoleOrRelation;

  ngOnInit(): void {
    this.towerService.getTowers().subscribe((list) => this.towers.set(list));
    this.load();
  }

  setResiding(value: boolean): void {
    this.residing = value;
    this.pageNumber.set(1);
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
    this.residentService
      .getResidents({
        q: this.q.trim() || undefined,
        towerId: this.towerId || undefined,
        residing: this.residing,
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
    this.router.navigate(['/manager/residents', id]);
  }

  onHeadCreated(residentId: string): void {
    this.router.navigate(['/manager/residents', residentId]);
  }
}
