import { Component, OnInit, inject, signal } from '@angular/core';
import {
  RESIDENCY_RELATION_LABELS,
  ResidentProfileResponse,
  VEHICLE_TYPE_LABELS,
  extractApiErrorMessage,
  formatDate,
} from '../../../core/models/api.models-barrel';
import { AuthService } from '../../../core/services/auth.service';
import { ResidentPortalService } from '../../../core/services/resident-portal.service';
import { ChangePasswordModalComponent } from '../../../shared/components/change-password-modal.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { HouseholdMemberCreateModalComponent } from '../modals/household-member-create-modal.component';

@Component({
  selector: 'app-resident-profile-page',
  standalone: true,
  imports: [
    PageHeaderComponent,
    ChangePasswordModalComponent,
    HouseholdMemberCreateModalComponent,
  ],
  template: `
    <app-page-header
      title="Hồ sơ của tôi"
      subtitle="Muốn thay đổi thông tin cá nhân, vui lòng liên hệ Ban quản lý."
    >
      <ng-container actions>
        <button type="button" class="bt bg" (click)="auth.logout()">Đăng xuất</button>
      </ng-container>
    </app-page-header>

    @if (errorMsg()) {
      <div class="nt nt-error">{{ errorMsg() }}</div>
    }

    @if (loading() && !profile()) {
      <div class="cd"><div class="empty-state">Đang tải thông tin hồ sơ...</div></div>
    } @else if (profile(); as p) {
      <div class="gr" style="align-items: flex-start">
        <div style="flex: 1; display: flex; flex-direction: column; gap: 14px">
          <div class="cd">
            <h2>Thông tin cá nhân</h2>
            <div class="gr">
              <div class="f">
                <span class="lb">Họ tên</span>
                <span>{{ p.personal.fullName }}</span>
              </div>
              <div class="f">
                <span class="lb">Ngày sinh</span>
                <span>{{ fmtDate(p.personal.birthDate) }}</span>
              </div>
            </div>
            <div class="gr">
              <div class="f">
                <span class="lb">Điện thoại</span>
                <span>{{ p.personal.phone || '—' }}</span>
              </div>
              <div class="f">
                <span class="lb">Email</span>
                <span>{{ p.personal.email || '—' }}</span>
              </div>
            </div>
            <div class="f">
              <span class="lb">CCCD</span>
              <span>{{ p.personal.nationalIdMasked || '—' }}</span>
            </div>
          </div>

          <div class="cd">
            <h2>Tài khoản</h2>
            <div class="f">
              <span class="lb">Tên đăng nhập</span>
              <span>{{ p.account.username }}</span>
            </div>
            <div class="rw sp">
              <span>Mật khẩu ••••••••</span>
              <button type="button" class="bt bg" (click)="showChangePwModal.set(true)">
                Đổi mật khẩu
              </button>
            </div>
          </div>
        </div>

        <div style="flex: 1; display: flex; flex-direction: column; gap: 14px">
          <div class="cd">
            <h2>Căn hộ</h2>
            <div class="gr">
              <div class="f">
                <span class="lb">Căn hộ</span>
                <span>{{ p.apartment.code }} · {{ p.apartment.towerName }}, tầng {{ p.apartment.floor }}</span>
              </div>
              <div class="f">
                <span class="lb">Diện tích</span>
                <span>{{ p.apartment.areaM2 }} m²</span>
              </div>
            </div>
            <div class="gr">
              <div class="f">
                <span class="lb">Phòng ngủ / vệ sinh</span>
                <span>{{ p.apartment.bedrooms }} / {{ p.apartment.bathrooms }}</span>
              </div>
              <div class="f">
                <span class="lb">Cư trú từ</span>
                <span>{{ fmtDate(p.apartment.residingSince) }}</span>
              </div>
            </div>
          </div>

          <div class="cd">
            <div class="rw sp">
              <h2>Người cùng ở</h2>
              <button type="button" class="bt bt-sm" (click)="showAddMemberModal.set(true)">
                + Thêm thành viên
              </button>
            </div>
            @if (p.housemates.length === 0) {
              <p class="mu">Chưa có thành viên nào khác được khai báo.</p>
            } @else {
              @for (hm of p.housemates; track hm.residentId) {
                <div class="rw sp">
                  <span>{{ hm.fullName }} · {{ relationLabel(hm.relation) }}</span>
                  <span class="mu">{{ hm.phone || '—' }}</span>
                </div>
              }
            }
          </div>

          <div class="cd">
            <h2>Phương tiện</h2>
            @if (p.vehicles.length === 0) {
              <p class="mu">Căn hộ chưa có phương tiện nào đang gửi.</p>
            } @else {
              @for (v of p.vehicles; track v.id) {
                <div class="rw sp">
                  <span>{{ vehicleLabel(v.type) }} · {{ v.plateNumber }}</span>
                  <span class="mu">{{ v.cardNumber }}</span>
                </div>
              }
            }
          </div>
        </div>
      </div>

      <app-change-password-modal
        [open]="showChangePwModal()"
        (closed)="showChangePwModal.set(false)"
      />

      <app-household-member-create-modal
        [open]="showAddMemberModal()"
        [apartmentCode]="p.apartment.code"
        (closed)="showAddMemberModal.set(false)"
        (created)="load()"
      />
    }
  `,
})
export class ResidentProfilePageComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly portalService = inject(ResidentPortalService);

  readonly profile = signal<ResidentProfileResponse | null>(null);
  readonly loading = signal(true);
  readonly errorMsg = signal('');

  readonly showChangePwModal = signal(false);
  readonly showAddMemberModal = signal(false);

  readonly fmtDate = formatDate;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMsg.set('');
    this.portalService.getProfile().subscribe({
      next: (res) => {
        this.profile.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(extractApiErrorMessage(err));
      },
    });
  }

  relationLabel(rel: ResidentProfileResponse['housemates'][number]['relation']): string {
    return RESIDENCY_RELATION_LABELS[rel] ?? rel;
  }

  vehicleLabel(type: ResidentProfileResponse['vehicles'][number]['type']): string {
    return VEHICLE_TYPE_LABELS[type] ?? type;
  }
}
