import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  ApartmentListItem,
  ApartmentStatus,
  TowerItem,
  extractApiErrorMessage,
  formatVnd,
} from '../../../core/models/api.models-barrel';
import { ApartmentService } from '../../../core/services/apartment.service';
import { TowerService } from '../../../core/services/tower.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { ApartmentCreateModalComponent } from './apartment-create-modal.component';

@Component({
  selector: 'app-apartment-list-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    PaginationComponent,
    StatusBadgeComponent,
    ApartmentCreateModalComponent,
  ],
  template: `
    <app-page-header title="Căn hộ" [subtitle]="total() + ' căn hộ'">
      <ng-container actions>
        <button type="button" class="bt" (click)="showCreateModal.set(true)">+ Thêm căn hộ</button>
      </ng-container>
    </app-page-header>

    <div class="rw">
      <input
        class="i"
        style="width: 260px"
        placeholder="Tìm mã căn, tên chủ hộ..."
        [(ngModel)]="q"
        (keyup.enter)="onFilterChange()"
      />
      <select class="i" style="width: 160px" [(ngModel)]="towerId" (ngModelChange)="onFilterChange()">
        <option value="">Tất cả tòa</option>
        @for (tw of towers(); track tw.id) {
          <option [value]="tw.id">{{ tw.name }}</option>
        }
      </select>
      <select class="i" style="width: 170px" [(ngModel)]="status" (ngModelChange)="onFilterChange()">
        <option value="">Mọi trạng thái</option>
        <option value="OCCUPIED">Đang ở</option>
        <option value="VACANT">Trống</option>
        <option value="REPAIRING">Đang sửa chữa</option>
      </select>
      <button type="button" class="bt bg" (click)="onFilterChange()">Lọc</button>
    </div>

    @if (errorMsg()) {
      <div class="nt nt-error">{{ errorMsg() }}</div>
    }

    <div class="cd cd-table">
      @if (loading()) {
        <div class="empty-state">Đang tải danh sách căn hộ...</div>
      } @else if (items().length === 0) {
        <div class="empty-state">Không tìm thấy căn hộ nào phù hợp.</div>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Căn hộ</th>
              <th>Tòa / tầng</th>
              <th>Diện tích</th>
              <th>Chủ hộ</th>
              <th>Trạng thái</th>
              <th>Công nợ</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (apt of items(); track apt.id) {
              <tr class="clickable-row" (click)="goToDetail(apt.id)">
                <td><b>{{ apt.code }}</b></td>
                <td>{{ apt.tower.code }} / {{ apt.floor }}</td>
                <td>{{ apt.areaM2 }} m²</td>
                <td>{{ apt.head?.fullName || 'Chưa có' }}</td>
                <td><app-status-badge kind="apartment" [value]="apt.status" /></td>
                <td>{{ fmtVnd(apt.debtAmount) }}</td>
                <td (click)="$event.stopPropagation()">
                  <a [routerLink]="['/manager/apartments', apt.id]">Xem chi tiết</a>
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
      unit="căn"
      (pageChange)="onPageChange($event)"
    />

    <app-apartment-create-modal
      [open]="showCreateModal()"
      (closed)="showCreateModal.set(false)"
      (created)="onCreated($event.id)"
    />
  `,
})
export class ApartmentListPageComponent implements OnInit {
  private readonly apartmentService = inject(ApartmentService);
  private readonly towerService = inject(TowerService);
  private readonly router = inject(Router);

  readonly towers = signal<TowerItem[]>([]);
  readonly items = signal<ApartmentListItem[]>([]);
  readonly total = signal(0);
  readonly pageNumber = signal(1);
  readonly pageSize = 20;
  readonly loading = signal(true);
  readonly errorMsg = signal('');
  readonly showCreateModal = signal(false);

  q = '';
  towerId = '';
  status: ApartmentStatus | '' = '';

  readonly fmtVnd = formatVnd;

  ngOnInit(): void {
    this.towerService.getTowers().subscribe((list) => this.towers.set(list));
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
    this.apartmentService
      .getApartments({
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
    this.router.navigate(['/manager/apartments', id]);
  }

  onCreated(newId: string): void {
    this.router.navigate(['/manager/apartments', newId]);
  }
}
