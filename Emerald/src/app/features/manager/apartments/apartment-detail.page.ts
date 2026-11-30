import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  ApartmentDetailResponse,
  ApartmentResidencyItem,
  ApartmentVehiclesResponse,
  IncidentListItem,
  InvoiceListItem,
  VEHICLE_TYPE_LABELS,
  VehicleItem,
  extractApiErrorMessage,
  formatDate,
  formatRoleOrRelation,
  formatShortDate,
  formatVnd,
  todayIsoDate,
} from '../../../core/models/api.models-barrel';
import { ApartmentService } from '../../../core/services/apartment.service';
import { BillingInvoiceService } from '../../../core/services/billing-invoice.service';
import { IncidentService } from '../../../core/services/incident.service';
import { ToastService } from '../../../core/services/toast.service';
import { ModalDialogComponent } from '../../../shared/components/modal-dialog.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatCardComponent } from '../../../shared/components/stat-card.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { TabItem, TabNavComponent } from '../../../shared/components/tab-nav.component';
import { ResidentHeadCreateModalComponent } from '../residents/resident-head-create-modal.component';
import { MoveOutModalComponent, MoveOutTarget } from '../shared/move-out-modal.component';
import { VehicleCreateModalComponent } from './vehicle-create-modal.component';

type ApartmentTab = 'overview' | 'residencies' | 'vehicles' | 'invoices' | 'incidents';

@Component({
  selector: 'app-apartment-detail-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    StatusBadgeComponent,
    TabNavComponent,
    StatCardComponent,
    ModalDialogComponent,
    VehicleCreateModalComponent,
    MoveOutModalComponent,
    ResidentHeadCreateModalComponent,
  ],
  template: `
    @if (errorMsg()) {
      <div class="nt nt-error">{{ errorMsg() }}</div>
    }

    @if (loading() && !apartment()) {
      <div class="cd"><div class="empty-state">Đang tải thông tin căn hộ...</div></div>
    } @else if (apartment(); as apt) {
      <app-page-header
        [title]="'Căn hộ ' + apt.code"
        backLink="/manager/apartments"
        backLabel="Danh sách căn hộ"
      >
        <app-status-badge badge kind="apartment" [value]="apt.status" />
        <ng-container actions>
          @if (apt.head) {
            <button type="button" class="bt bg" (click)="openHeadMoveOut()">Ghi nhận dọn đi</button>
          } @else if (apt.status !== 'REPAIRING') {
            <button type="button" class="bt" (click)="showAddHeadModal.set(true)">+ Thêm chủ hộ</button>
          }
        </ng-container>
      </app-page-header>

      <app-tab-nav [tabs]="tabs()" />

      <!-- TAB 1: TỔNG QUAN -->
      @if (activeTab() === 'overview') {
        <div class="gr">
          <div class="cd" style="flex: 1">
            <h2>Thông tin căn hộ</h2>
            <div class="gr">
              <div class="f">
                <span class="lb">Tòa / tầng</span>
                <span>{{ apt.tower.name }} / {{ apt.floor }}</span>
              </div>
              <div class="f">
                <span class="lb">Diện tích</span>
                <span>{{ apt.areaM2 }} m² {{ apt.serviceTierName ? '· ' + apt.serviceTierName : '' }}</span>
              </div>
              <div class="f">
                <span class="lb">Số phòng</span>
                <span>{{ apt.bedrooms }} PN, {{ apt.bathrooms }} WC</span>
              </div>
            </div>
            <div class="gr">
              <div class="f">
                <span class="lb">Chủ hộ</span>
                @if (apt.head) {
                  <a [routerLink]="['/manager/residents', apt.head.residentId]">
                    {{ apt.head.fullName }}
                  </a>
                } @else {
                  <span class="mu">Chưa có chủ hộ</span>
                }
              </div>
              <div class="f">
                <span class="lb">Đang cư trú</span>
                <span>{{ apt.occupantCount }} người</span>
              </div>
              <div class="f">
                <span class="lb">Công nợ hiện tại</span>
                <span>{{ fmtVnd(apt.debt.totalAmount) }}</span>
              </div>
            </div>
          </div>

          <div class="cd" style="width: 270px; flex: none">
            <h2>Phương tiện</h2>
            <div class="rw sp">
              <span>Xe máy</span>
              <b>{{ motorbikeQuotaText() }}</b>
            </div>
            <div class="rw sp">
              <span>Ô tô</span>
              <b>{{ carQuotaText() }}</b>
            </div>
            <a [routerLink]="['/manager/apartments', apt.id, 'vehicles']">Xem chi tiết</a>
          </div>
        </div>

        <h2>Lịch sử cư trú</h2>
        <div class="cd cd-table">
          @if (apt.residencyHistory.length === 0) {
            <div class="empty-state">Chưa có lịch sử cư trú.</div>
          } @else {
            <table>
              <thead>
                <tr>
                  <th>Cư dân</th>
                  <th>Quan hệ</th>
                  <th>Bắt đầu</th>
                  <th>Kết thúc</th>
                </tr>
              </thead>
              <tbody>
                @for (h of apt.residencyHistory; track h.residencyId) {
                  <tr>
                    <td>
                      <a [routerLink]="['/manager/residents', h.resident.id]">
                        {{ h.resident.fullName }}
                      </a>
                    </td>
                    <td>{{ fmtRole(h.role, h.relation) }}</td>
                    <td>{{ fmtDate(h.startDate) }}</td>
                    <td>{{ h.endDate ? fmtDate(h.endDate) : 'Hiện tại' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
      }

      <!-- TAB 2: CƯ TRÚ -->
      @if (activeTab() === 'residencies') {
        <div class="gr">
          <app-stat-card compact label="Diện tích" [value]="apt.areaM2 + ' m²'" />
          <app-stat-card compact label="Phòng ngủ" [value]="apt.bedrooms" />
          <app-stat-card compact label="Phòng vệ sinh" [value]="apt.bathrooms" />
          <app-stat-card compact label="Đang cư trú" [value]="currentResidencies().length + ' người'" />
        </div>

        <div class="rw sp">
          <h2>Cư dân đang cư trú</h2>
        </div>

        <div class="cd cd-table">
          @if (currentResidencies().length === 0) {
            <div class="empty-state">Hiện không có cư dân nào đang cư trú tại căn hộ này.</div>
          } @else {
            <table>
              <thead>
                <tr>
                  <th>Họ tên</th>
                  <th>Quan hệ</th>
                  <th>Điện thoại</th>
                  <th>Bắt đầu cư trú</th>
                  <th>Tài khoản</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (r of currentResidencies(); track r.residencyId) {
                  <tr>
                    <td>
                      @if (r.role === 'HEAD') {
                        <b>{{ r.resident.fullName }}</b>
                      } @else {
                        {{ r.resident.fullName }}
                      }
                    </td>
                    <td>
                      <app-status-badge
                        kind="role"
                        [value]="r.role"
                        [extra]="fmtRole(r.role, r.relation)"
                      />
                    </td>
                    <td>{{ r.resident.phone || '—' }}</td>
                    <td>{{ fmtDate(r.startDate) }}</td>
                    <td>
                      <app-status-badge
                        kind="account"
                        [value]="r.resident.hasAccount ? 'ACTIVE' : 'NONE'"
                      />
                    </td>
                    <td>
                      <a [routerLink]="['/manager/residents', r.resident.id]">Xem hồ sơ</a>
                      ·
                      <button type="button" class="link-action" (click)="openResidentMoveOut(r)">
                        Ghi nhận chuyển đi
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
      }

      <!-- TAB 3: PHƯƠNG TIỆN -->
      @if (activeTab() === 'vehicles') {
        <div class="gr">
          <app-stat-card compact label="Xe máy / hạn mức" [value]="motorbikeQuotaText()" />
          <app-stat-card compact label="Ô tô / hạn mức" [value]="carQuotaText()" />
          <app-stat-card
            compact
            label="Phí gửi xe tháng này"
            [value]="fmtVnd(vehiclesData()?.parkingFee?.totalAmount ?? 0)"
          />
        </div>

        <div class="rw sp">
          <h2>Phương tiện đã đăng ký</h2>
          <button type="button" class="bt" (click)="showAddVehicleModal.set(true)">
            + Thêm phương tiện
          </button>
        </div>

        <div class="cd cd-table">
          @if (!vehiclesData() || vehiclesData()!.items.length === 0) {
            <div class="empty-state">Chưa có phương tiện nào được đăng ký.</div>
          } @else {
            <table>
              <thead>
                <tr>
                  <th>Loại xe</th>
                  <th>Biển số</th>
                  <th>Số thẻ</th>
                  <th>Người sử dụng</th>
                  <th>Ngày cấp thẻ</th>
                  <th>Trạng thái</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (v of vehiclesData()!.items; track v.id) {
                  <tr>
                    <td>{{ vehicleLabel(v.type) }}</td>
                    <td><b>{{ v.plateNumber }}</b></td>
                    <td>{{ v.cardNumber }}</td>
                    <td>{{ v.user.fullName }}</td>
                    <td>{{ fmtDate(v.issuedAt) }}</td>
                    <td>
                      <app-status-badge kind="vehicle" [value]="v.status" [extra]="v.revokedAt" />
                    </td>
                    <td>
                      @if (v.status === 'ACTIVE') {
                        <button type="button" class="link-action" (click)="openRevokeDialog(v)">
                          Thu hồi thẻ
                        </button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
        <p class="mu">Phí gửi xe tự động tính vào hóa đơn của căn.</p>
      }

      <!-- TAB 4: HÓA ĐƠN -->
      @if (activeTab() === 'invoices') {
        <div class="gr">
          <app-stat-card compact label="Công nợ hiện tại" [value]="fmtVnd(apt.debt.totalAmount)" />
          <app-stat-card compact label="Hóa đơn quá hạn" [value]="apt.debt.overdueInvoiceCount" />
          <app-stat-card
            compact
            label="Đã thanh toán"
            [value]="paidInvoicesCount() + ' hóa đơn'"
          />
        </div>

        <div class="cd cd-table">
          @if (apartmentInvoices().length === 0) {
            <div class="empty-state">Căn hộ chưa có hóa đơn nào.</div>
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
                @for (inv of apartmentInvoices(); track inv.id) {
                  <tr>
                    <td>Tháng {{ inv.period.month }}/{{ inv.period.year }}</td>
                    <td>{{ fmtVnd(inv.totalAmount) }}</td>
                    <td>{{ fmtDate(inv.dueDate) }}</td>
                    <td><app-status-badge kind="invoice" [value]="inv.displayStatus" /></td>
                    <td>{{ inv.paidOn ? fmtDate(inv.paidOn) : '—' }}</td>
                    <td>
                      <a [routerLink]="['/manager/invoices', inv.id]">
                        {{ inv.status === 'PENDING' ? 'Xem chi tiết · Ghi nhận thanh toán' : 'Xem chi tiết' }}
                      </a>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
      }

      <!-- TAB 5: SỰ CỐ -->
      @if (activeTab() === 'incidents') {
        <div class="gr">
          <app-stat-card compact label="Mới" [value]="incidentCountBy('NEW')" />
          <app-stat-card compact label="Đang xử lý" [value]="incidentOpenInProgressCount()" />
          <app-stat-card compact label="Đã đóng" [value]="incidentCountBy('CLOSED')" />
        </div>

        <div class="cd cd-table">
          @if (apartmentIncidents().length === 0) {
            <div class="empty-state">Căn hộ chưa có yêu cầu sự cố nào.</div>
          } @else {
            <table>
              <thead>
                <tr>
                  <th>Yêu cầu</th>
                  <th>Người báo</th>
                  <th>Ngày gửi</th>
                  <th>Người phụ trách</th>
                  <th>Trạng thái</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (inc of apartmentIncidents(); track inc.id) {
                  <tr>
                    <td><b>{{ inc.title }}</b></td>
                    <td>{{ inc.reporterName }}</td>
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
                      <a [routerLink]="['/manager/incidents', inc.id]">Xem chi tiết</a>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
      }

      <!-- MODALS -->
      <app-vehicle-create-modal
        [open]="showAddVehicleModal()"
        [apartmentId]="apt.id"
        [apartmentCode]="apt.code"
        [quotas]="vehiclesData()?.quotas ?? []"
        (closed)="showAddVehicleModal.set(false)"
        (created)="reloadVehicles()"
      />

      <app-move-out-modal
        [open]="!!moveOutTarget()"
        [target]="moveOutTarget()"
        (closed)="moveOutTarget.set(null)"
        (completed)="reloadAll()"
      />

      <app-resident-head-create-modal
        [open]="showAddHeadModal()"
        [preselectedApartmentId]="apt.id"
        (closed)="showAddHeadModal.set(false)"
        (created)="reloadAll()"
      />

      <app-modal-dialog
        [open]="!!revokingVehicle()"
        title="Thu hồi thẻ xe"
        [subtitle]="
          revokingVehicle()
            ? revokingVehicle()!.cardNumber + ' · ' + revokingVehicle()!.plateNumber
            : ''
        "
        [maxWidth]="440"
        (closed)="revokingVehicle.set(null)"
      >
        <div class="f">
          <span class="lb">Ngày thu hồi *</span>
          <input class="i" type="date" [(ngModel)]="revokeDate" />
        </div>
        <div class="rw" style="justify-content: flex-end">
          <button type="button" class="bt bg" (click)="revokingVehicle.set(null)">Hủy</button>
          <button type="button" class="bt bd" [disabled]="revokingBusy()" (click)="confirmRevoke()">
            {{ revokingBusy() ? 'Đang thu hồi...' : 'Thu hồi thẻ' }}
          </button>
        </div>
      </app-modal-dialog>
    }
  `,
})
export class ApartmentDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly apartmentService = inject(ApartmentService);
  private readonly billingService = inject(BillingInvoiceService);
  private readonly incidentService = inject(IncidentService);
  private readonly toast = inject(ToastService);

  readonly apartmentId = signal('');
  readonly activeTab = signal<ApartmentTab>('overview');
  readonly apartment = signal<ApartmentDetailResponse | null>(null);
  readonly currentResidencies = signal<ApartmentResidencyItem[]>([]);
  readonly vehiclesData = signal<ApartmentVehiclesResponse | null>(null);
  readonly apartmentInvoices = signal<InvoiceListItem[]>([]);
  readonly apartmentIncidents = signal<IncidentListItem[]>([]);

  readonly loading = signal(true);
  readonly errorMsg = signal('');

  readonly showAddVehicleModal = signal(false);
  readonly showAddHeadModal = signal(false);
  readonly moveOutTarget = signal<MoveOutTarget | null>(null);
  readonly revokingVehicle = signal<VehicleItem | null>(null);
  readonly revokingBusy = signal(false);
  revokeDate = todayIsoDate();

  readonly fmtVnd = formatVnd;
  readonly fmtDate = formatDate;
  readonly fmtShortDate = formatShortDate;
  readonly fmtRole = formatRoleOrRelation;

  readonly tabs = computed<TabItem[]>(() => {
    const id = this.apartmentId();
    return [
      { label: 'Tổng quan', link: ['/manager/apartments', id, 'overview'] },
      { label: 'Cư trú', link: ['/manager/apartments', id, 'residencies'] },
      { label: 'Phương tiện', link: ['/manager/apartments', id, 'vehicles'] },
      { label: 'Hóa đơn', link: ['/manager/apartments', id, 'invoices'] },
      { label: 'Sự cố', link: ['/manager/apartments', id, 'incidents'] },
    ];
  });

  readonly motorbikeQuotaText = computed(() => {
    const q = this.vehiclesData()?.quotas.find((x) => x.type === 'MOTORBIKE');
    return q ? `${q.used} / ${q.max}` : '0 / —';
  });

  readonly carQuotaText = computed(() => {
    const q = this.vehiclesData()?.quotas.find((x) => x.type === 'CAR');
    return q ? `${q.used} / ${q.max}` : '0 / —';
  });

  readonly paidInvoicesCount = computed(
    () => this.apartmentInvoices().filter((i) => i.status === 'PAID').length
  );

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id') || '';
      const tab = (params.get('tab') as ApartmentTab) || 'overview';
      const idChanged = id !== this.apartmentId();
      this.apartmentId.set(id);
      this.activeTab.set(tab);
      if (idChanged && id) {
        this.reloadAll();
      } else if (id) {
        this.loadTabData(tab);
      }
    });
  }

  reloadAll(): void {
    const id = this.apartmentId();
    if (!id) return;
    this.loading.set(true);
    this.errorMsg.set('');

    this.apartmentService.getApartmentDetail(id).subscribe({
      next: (apt) => {
        this.apartment.set(apt);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(extractApiErrorMessage(err));
      },
    });

    this.reloadVehicles();
    this.reloadResidencies();
    this.loadTabData(this.activeTab());
  }

  private loadTabData(tab: ApartmentTab): void {
    const id = this.apartmentId();
    if (!id) return;
    if (tab === 'residencies') {
      this.reloadResidencies();
    } else if (tab === 'vehicles') {
      this.reloadVehicles();
    } else if (tab === 'invoices') {
      this.billingService.getInvoices({ apartmentId: id, pageSize: 50 }).subscribe({
        next: (res) => this.apartmentInvoices.set(res.items ?? []),
      });
    } else if (tab === 'incidents') {
      this.incidentService.getIncidents({ apartmentId: id, pageSize: 50 }).subscribe({
        next: (res) => this.apartmentIncidents.set(res.items ?? []),
      });
    }
  }

  reloadResidencies(): void {
    const id = this.apartmentId();
    if (!id) return;
    this.apartmentService.getApartmentResidencies(id, true).subscribe({
      next: (res) => this.currentResidencies.set(res.items ?? []),
    });
  }

  reloadVehicles(): void {
    const id = this.apartmentId();
    if (!id) return;
    this.apartmentService.getApartmentVehicles(id, 'ALL').subscribe({
      next: (res) => this.vehiclesData.set(res),
    });
  }

  vehicleLabel(type: VehicleItem['type']): string {
    return VEHICLE_TYPE_LABELS[type] ?? type;
  }

  incidentCountBy(status: string): number {
    return this.apartmentIncidents().filter((i) => i.status === status).length;
  }

  incidentOpenInProgressCount(): number {
    return this.apartmentIncidents().filter(
      (i) => i.status === 'IN_PROGRESS' || i.status === 'ACKNOWLEDGED'
    ).length;
  }

  openHeadMoveOut(): void {
    const apt = this.apartment();
    if (!apt?.head) return;
    const headRes =
      this.currentResidencies().find((r) => r.role === 'HEAD') ??
      apt.residencyHistory.find((r) => r.role === 'HEAD' && !r.endDate);
    if (!headRes) {
      this.toast.error('Không tìm thấy bản ghi cư trú hiện tại của chủ hộ.');
      return;
    }
    this.moveOutTarget.set({
      residencyId: headRes.residencyId,
      residentId: apt.head.residentId,
      fullName: apt.head.fullName,
      role: 'HEAD',
      apartmentId: apt.id,
      apartmentCode: apt.code,
    });
  }

  openResidentMoveOut(r: ApartmentResidencyItem): void {
    const apt = this.apartment();
    if (!apt) return;
    this.moveOutTarget.set({
      residencyId: r.residencyId,
      residentId: r.resident.id,
      fullName: r.resident.fullName,
      role: r.role,
      relationLabel: formatRoleOrRelation(r.role, r.relation),
      apartmentId: apt.id,
      apartmentCode: apt.code,
    });
  }

  openRevokeDialog(v: VehicleItem): void {
    this.revokeDate = todayIsoDate();
    this.revokingVehicle.set(v);
  }

  confirmRevoke(): void {
    const v = this.revokingVehicle();
    if (!v) return;
    this.revokingBusy.set(true);
    this.apartmentService.revokeVehicle(v.id, { revokedAt: this.revokeDate || null }).subscribe({
      next: () => {
        this.revokingBusy.set(false);
        this.revokingVehicle.set(null);
        this.toast.success(`Đã thu hồi thẻ xe ${v.cardNumber}.`);
        this.reloadVehicles();
      },
      error: (err) => {
        this.revokingBusy.set(false);
        this.toast.error(extractApiErrorMessage(err));
      },
    });
  }
}
