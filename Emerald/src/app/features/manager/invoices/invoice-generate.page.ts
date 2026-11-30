import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  BillingAvailableMonthsResponse,
  BillingPeriodPreviewResponse,
  CurrentFeeTariffsResponse,
  FeeType,
  InvoiceLineItem,
  TowerItem,
  defaultDueDateForMonth,
  extractApiErrorMessage,
  formatVnd,
} from '../../../core/models/api.models-barrel';
import { BillingInvoiceService } from '../../../core/services/billing-invoice.service';
import { TowerService } from '../../../core/services/tower.service';
import { ToastService } from '../../../core/services/toast.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-invoice-generate-page',
  standalone: true,
  imports: [
    FormsModule,
    PageHeaderComponent,
    PaginationComponent,
    StatusBadgeComponent,
  ],
  template: `
    <app-page-header
      title="Tạo hóa đơn tháng"
      subtitle="Tính tự động theo diện tích và số xe. Phát hành ngay khi bấm nút."
      backLink="/manager/invoices"
      backLabel="Danh sách hóa đơn"
    >
      <ng-container actions>
        <div class="gr" style="width: 460px; max-width: 100%">
          <div class="f">
            <span class="lb">Tháng *</span>
            <select class="i" [(ngModel)]="selectedMonthKey" (ngModelChange)="onMonthChange($event)">
              @for (m of availableMonths(); track m.label) {
                <option [value]="m.year + '-' + m.month">Tháng {{ m.label }}</option>
              }
            </select>
          </div>
          <div class="f">
            <span class="lb">Hạn thanh toán *</span>
            <input class="i" type="date" [(ngModel)]="dueDate" />
          </div>
        </div>
      </ng-container>
    </app-page-header>

    @if (errorMsg()) {
      <div class="nt nt-error">{{ errorMsg() }}</div>
    }

    <div class="gr">
      <div class="cd" style="flex: 1">
        <h2>Đơn giá áp dụng</h2>
        @if (tariffs(); as t) {
          <p class="mu">{{ tariffsSummaryText(t) }}</p>
        } @else {
          <p class="mu">Đang tải biểu giá hiện hành...</p>
        }
      </div>

      <div class="cd" style="width: 300px; flex: none; gap: 4px">
        <h2>Sẽ phát hành</h2>
        <b style="font-size: 26px">{{ preview()?.invoiceCount ?? 0 }} hóa đơn</b>
        <p class="mu">
          Bỏ qua {{ preview()?.skippedVacantCount ?? 0 }} căn Trống
          @if (preview()) {
            · Tổng {{ fmtVnd(preview()!.totalAmount) }}
          }
        </p>
      </div>
    </div>

    @if (preview()?.warnings?.length) {
      <div class="nt">
        @for (w of preview()!.warnings; track w.apartmentCode) {
          <div><b>{{ w.apartmentCode }}</b>: {{ w.message }}</div>
        }
      </div>
    }

    <div class="rw">
      <input
        class="i"
        style="width: 240px"
        placeholder="Tìm mã căn hộ..."
        [(ngModel)]="q"
        (keyup.enter)="onPreviewFilterChange()"
      />
      <select
        class="i"
        style="width: 160px"
        [(ngModel)]="towerId"
        (ngModelChange)="onPreviewFilterChange()"
      >
        <option value="">Tất cả tòa</option>
        @for (tw of towers(); track tw.id) {
          <option [value]="tw.id">{{ tw.name }}</option>
        }
      </select>
      <button type="button" class="bt bg" (click)="onPreviewFilterChange()">Lọc xem trước</button>
    </div>

    <div class="cd cd-table">
      @if (loadingPreview()) {
        <div class="empty-state">Đang tính toán xem trước hóa đơn...</div>
      } @else if (!preview() || preview()!.apartments.items.length === 0) {
        <div class="empty-state">Không có căn hộ nào đủ điều kiện phát hành trong kỳ này.</div>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Căn hộ</th>
              <th>Chủ hộ</th>
              <th>Diện tích</th>
              <th>Mức dịch vụ</th>
              <th>Phí quản lý</th>
              <th>Phí dịch vụ</th>
              <th>Phí gửi xe</th>
              <th>Tổng</th>
            </tr>
          </thead>
          <tbody>
            @for (row of preview()!.apartments.items; track row.apartmentId) {
              <tr>
                <td>
                  <b>{{ row.code }}</b>
                  @if (row.apartmentStatus === 'REPAIRING') {
                    <app-status-badge kind="apartment" value="REPAIRING" style="margin-left: 6px" />
                  }
                </td>
                <td>{{ row.recipientName }}</td>
                <td>{{ row.areaM2 }} m²</td>
                <td>{{ row.serviceTierName || '—' }}</td>
                <td>{{ fmtVnd(feeBy(row.items, 'MANAGEMENT')) }}</td>
                <td>{{ fmtVnd(feeBy(row.items, 'SERVICE')) }}</td>
                <td>{{ fmtVnd(parkingFeeOf(row.items)) }}</td>
                <td><b>{{ fmtVnd(row.totalAmount) }}</b></td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>

    @if (preview()) {
      <app-pagination
        [total]="preview()!.apartments.total"
        [pageNumber]="pageNumber()"
        [pageSize]="pageSize"
        [itemCount]="preview()!.apartments.items.length"
        unit="căn"
        (pageChange)="onPageChange($event)"
      />
    }

    <div class="rw sp">
      <p class="mu">Phát hành xong hóa đơn bị khóa. Nếu sai, hủy hóa đơn rồi phát hành lại.</p>
      <button
        type="button"
        class="bt"
        [disabled]="issuing() || !preview() || preview()!.invoiceCount === 0"
        (click)="issue()"
      >
        {{
          issuing()
            ? 'Đang phát hành...'
            : 'Phát hành ' + (preview()?.invoiceCount ?? 0) + ' hóa đơn'
        }}
      </button>
    </div>
  `,
})
export class InvoiceGeneratePageComponent implements OnInit {
  private readonly billingService = inject(BillingInvoiceService);
  private readonly towerService = inject(TowerService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly availableMonths = signal<BillingAvailableMonthsResponse['items']>([]);
  readonly tariffs = signal<CurrentFeeTariffsResponse | null>(null);
  readonly towers = signal<TowerItem[]>([]);
  readonly preview = signal<BillingPeriodPreviewResponse | null>(null);

  readonly pageNumber = signal(1);
  readonly pageSize = 20;
  readonly loadingPreview = signal(false);
  readonly issuing = signal(false);
  readonly errorMsg = signal('');

  selectedMonthKey = '';
  dueDate = '';
  q = '';
  towerId = '';

  readonly fmtVnd = formatVnd;

  readonly parsedYM = computed(() => {
    const [y, m] = this.selectedMonthKey.split('-').map(Number);
    return { year: y || 0, month: m || 0 };
  });

  ngOnInit(): void {
    this.towerService.getTowers().subscribe((list) => this.towers.set(list));
    this.billingService.getCurrentTariffs().subscribe({
      next: (t) => this.tariffs.set(t),
    });

    this.billingService.getAvailableMonths().subscribe({
      next: (res) => {
        const items = res.items ?? [];
        this.availableMonths.set(items);
        const def = res.defaultMonth ?? items[0];
        if (def) {
          this.selectedMonthKey = `${def.year}-${def.month}`;
          this.dueDate = defaultDueDateForMonth(def.year, def.month);
          this.loadPreview();
        }
      },
      error: (err) => this.errorMsg.set(extractApiErrorMessage(err)),
    });
  }

  onMonthChange(key: string): void {
    const [y, m] = key.split('-').map(Number);
    if (y && m) {
      this.dueDate = defaultDueDateForMonth(y, m);
      this.pageNumber.set(1);
      this.loadPreview();
    }
  }

  onPreviewFilterChange(): void {
    this.pageNumber.set(1);
    this.loadPreview();
  }

  onPageChange(p: number): void {
    this.pageNumber.set(p);
    this.loadPreview();
  }

  loadPreview(): void {
    const { year, month } = this.parsedYM();
    if (!year || !month) return;
    this.loadingPreview.set(true);
    this.errorMsg.set('');
    this.billingService
      .previewBillingPeriod({
        year,
        month,
        q: this.q.trim() || undefined,
        towerId: this.towerId || undefined,
        pageNumber: this.pageNumber(),
        pageSize: this.pageSize,
      })
      .subscribe({
        next: (res) => {
          this.preview.set(res);
          this.loadingPreview.set(false);
        },
        error: (err) => {
          this.loadingPreview.set(false);
          this.preview.set(null);
          this.errorMsg.set(extractApiErrorMessage(err));
        },
      });
  }

  tariffsSummaryText(t: CurrentFeeTariffsResponse): string {
    const parts: string[] = [];
    if (t.management) {
      parts.push(`Phí quản lý: ${formatVnd(t.management.amount)}`);
    }
    if (t.serviceTiers?.length) {
      const tiers = t.serviceTiers
        .map((st) => `${st.tierName} (${formatVnd(st.amount)})`)
        .join(', ');
      parts.push(`Phí dịch vụ: ${tiers}`);
    }
    const parking: string[] = [];
    if (t.parkingMotorbike) parking.push(`xe máy ${formatVnd(t.parkingMotorbike.amount)}`);
    if (t.parkingCar) parking.push(`ô tô ${formatVnd(t.parkingCar.amount)}`);
    if (parking.length) {
      parts.push(`Phí gửi xe: ${parking.join(', ')}`);
    }
    return parts.join(' · ') || 'Chưa cấu hình biểu giá.';
  }

  feeBy(items: InvoiceLineItem[], feeType: FeeType): number {
    return items.filter((i) => i.feeType === feeType).reduce((s, i) => s + i.amount, 0);
  }

  parkingFeeOf(items: InvoiceLineItem[]): number {
    return items
      .filter((i) => i.feeType === 'PARKING_MOTORBIKE' || i.feeType === 'PARKING_CAR')
      .reduce((s, i) => s + i.amount, 0);
  }

  issue(): void {
    const { year, month } = this.parsedYM();
    if (!year || !month || !this.dueDate) {
      this.errorMsg.set('Vui lòng chọn tháng và hạn thanh toán hợp lệ.');
      return;
    }

    this.issuing.set(true);
    this.errorMsg.set('');
    this.billingService
      .issueBillingPeriod({
        year,
        month,
        dueDate: this.dueDate,
      })
      .subscribe({
        next: (res) => {
          this.issuing.set(false);
          this.toast.success(
            `Đã phát hành ${res.issuedInvoiceCount} hóa đơn cho kỳ tháng ${res.month}/${res.year}.`
          );
          this.router.navigate(['/manager/invoices']);
        },
        error: (err) => {
          this.issuing.set(false);
          this.errorMsg.set(extractApiErrorMessage(err));
        },
      });
  }
}
