import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  END_REASON_LABELS,
  GENDER_LABELS,
  ResidentDetailResponse,
  extractApiErrorMessage,
  formatDate,
  formatDateTime,
  formatRoleOrRelation,
  generateTemporaryPassword,
} from '../../../core/models/api.models-barrel';
import { ResidentService } from '../../../core/services/resident.service';
import { ToastService } from '../../../core/services/toast.service';
import { ModalDialogComponent } from '../../../shared/components/modal-dialog.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { MoveOutModalComponent, MoveOutTarget } from '../shared/move-out-modal.component';
import { ResidentEditModalComponent } from './resident-edit-modal.component';

@Component({
  selector: 'app-resident-detail-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    StatusBadgeComponent,
    ModalDialogComponent,
    ResidentEditModalComponent,
    MoveOutModalComponent,
  ],
  template: `
    @if (errorMsg()) {
      <div class="nt nt-error">{{ errorMsg() }}</div>
    }

    @if (loading() && !resident()) {
      <div class="cd"><div class="empty-state">Đang tải hồ sơ cư dân...</div></div>
    } @else if (resident(); as r) {
      <app-page-header
        [title]="r.fullName"
        backLink="/manager/residents"
        backLabel="Danh sách cư dân"
      >
        <app-status-badge
          badge
          kind="custom"
          [value]="r.currentResidency ? 'Đang cư trú' : 'Đã chuyển đi'"
          [customClass]="r.currentResidency ? 'c' : 'x'"
        />
        <ng-container actions>
          @if (r.account && r.account.status === 'ACTIVE') {
            <button type="button" class="bt bg" (click)="openResetPassword()">
              Đặt lại mật khẩu
            </button>
            <button type="button" class="bt bd" (click)="showLockConfirm.set(true)">
              Khóa tài khoản
            </button>
          }
          @if (r.currentResidency) {
            <button type="button" class="bt bg" (click)="openMoveOut()">Ghi nhận chuyển đi</button>
          }
          <button type="button" class="bt" (click)="showEditModal.set(true)">
            Chỉnh sửa hồ sơ
          </button>
        </ng-container>
      </app-page-header>

      <div class="gr">
        <div class="cd" style="flex: 1">
          <h2>Thông tin cá nhân</h2>
          <div class="gr">
            <div class="f">
              <span class="lb">Ngày sinh</span>
              <span>{{ fmtDate(r.birthDate) }}</span>
            </div>
            <div class="f">
              <span class="lb">Giới tính</span>
              <span>{{ r.gender ? genderLabel(r.gender) : '—' }}</span>
            </div>
          </div>
          <div class="gr">
            <div class="f">
              <span class="lb">Điện thoại</span>
              <span>{{ r.phone || '—' }}</span>
            </div>
            <div class="f">
              <span class="lb">Email</span>
              <span>{{ r.email || '—' }}</span>
            </div>
          </div>
          <div class="f">
            <span class="lb">CCCD</span>
            <span>{{ r.nationalIdMasked || '—' }}</span>
          </div>
        </div>

        <div class="cd" style="flex: 1">
          <h2>Tài khoản</h2>
          @if (r.account; as acc) {
            <div class="gr">
              <div class="f">
                <span class="lb">Tên đăng nhập</span>
                <span>{{ acc.username }}</span>
              </div>
              <div class="f">
                <span class="lb">Trạng thái</span>
                <span><app-status-badge kind="account" [value]="acc.status" /></span>
              </div>
            </div>
            <div class="gr">
              <div class="f">
                <span class="lb">Ngày cấp</span>
                <span>{{ fmtDate(acc.createdAt) }}</span>
              </div>
              <div class="f">
                <span class="lb">Đăng nhập gần nhất</span>
                <span>{{ fmtDateTime(acc.lastLoginAt) }}</span>
              </div>
            </div>
          } @else {
            <p class="mu">Thành viên không có tài khoản đăng nhập cổng cư dân.</p>
          }
        </div>
      </div>

      @if (r.currentResidency; as cur) {
        <div class="cd">
          <h2>Căn hộ hiện tại</h2>
          <div class="rw sp">
            <span>
              <b>{{ cur.apartment.code }}</b> · {{ cur.apartment.towerName }}<br />
              <span class="mu">
                {{ fmtRole(cur.role, cur.relation) }} từ {{ fmtDate(cur.startDate) }}
                @if (cur.housemates.length > 0) {
                  · cùng ở: {{ housematesText(cur.housemates) }}
                }
              </span>
            </span>
            <a [routerLink]="['/manager/apartments', cur.apartment.id]">Xem căn hộ</a>
          </div>
        </div>
      }

      <h2>Lịch sử cư trú</h2>
      <div class="cd cd-table">
        @if (r.residencyHistory.length === 0) {
          <div class="empty-state">Chưa có lịch sử cư trú.</div>
        } @else {
          <table>
            <thead>
              <tr>
                <th>Căn hộ</th>
                <th>Quan hệ</th>
                <th>Bắt đầu</th>
                <th>Kết thúc</th>
                <th>Lý do</th>
              </tr>
            </thead>
            <tbody>
              @for (h of r.residencyHistory; track h.residencyId) {
                <tr>
                  <td>
                    <a [routerLink]="['/manager/apartments', h.apartment.id]">
                      {{ h.apartment.code }}
                    </a>
                  </td>
                  <td>{{ fmtRole(h.role, h.relation) }}</td>
                  <td>{{ fmtDate(h.startDate) }}</td>
                  <td>{{ h.endDate ? fmtDate(h.endDate) : 'Hiện tại' }}</td>
                  <td>{{ h.endReason ? endReasonLabel(h.endReason) : '—' }}</td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      <!-- EDIT MODAL -->
      <app-resident-edit-modal
        [open]="showEditModal()"
        [resident]="r"
        (closed)="showEditModal.set(false)"
        (updated)="resident.set($event)"
      />

      <!-- MOVE OUT MODAL -->
      <app-move-out-modal
        [open]="!!moveOutTarget()"
        [target]="moveOutTarget()"
        (closed)="moveOutTarget.set(null)"
        (completed)="load()"
      />

      <!-- RESET PASSWORD MODAL -->
      <app-modal-dialog
        [open]="showResetPwModal()"
        title="Đặt lại mật khẩu"
        [subtitle]="'Tài khoản ' + (r.account?.username || '')"
        [maxWidth]="460"
        (closed)="showResetPwModal.set(false)"
      >
        @if (resetPasswordResult()) {
          <div class="nt nt-success">
            Đã đặt lại mật khẩu thành công. Mật khẩu tạm thời mới là:
            <b>{{ resetPasswordResult() }}</b>
          </div>
          <p class="mu">
            Vui lòng gửi mật khẩu này cho cư dân. Cư dân sẽ phải đổi mật khẩu ở lần đăng nhập tiếp theo.
          </p>
          <div class="rw" style="justify-content: flex-end">
            <button type="button" class="bt" (click)="showResetPwModal.set(false)">Đóng</button>
          </div>
        } @else {
          <div class="f">
            <span class="lb">Mật khẩu tạm thời (để trống hệ thống sẽ tự sinh)</span>
            <div class="rw">
              <input class="i" style="flex: 1" [(ngModel)]="tempPasswordInput" />
              <button type="button" class="bt bg" (click)="randomizeTempPw()">Ngẫu nhiên</button>
            </div>
          </div>
          <div class="rw" style="justify-content: flex-end">
            <button type="button" class="bt bg" (click)="showResetPwModal.set(false)">Hủy</button>
            <button type="button" class="bt" [disabled]="actionBusy()" (click)="confirmResetPassword()">
              {{ actionBusy() ? 'Đang xử lý...' : 'Xác nhận đặt lại' }}
            </button>
          </div>
        }
      </app-modal-dialog>

      <!-- LOCK ACCOUNT MODAL -->
      <app-modal-dialog
        [open]="showLockConfirm()"
        title="Khóa tài khoản cư dân"
        [subtitle]="r.fullName + ' (' + (r.account?.username || '') + ')'"
        [maxWidth]="440"
        (closed)="showLockConfirm.set(false)"
      >
        <div class="nt">
          Sau khi khóa, cư dân sẽ không thể đăng nhập vào cổng cư dân nữa. Bạn có chắc chắn muốn khóa tài khoản này?
        </div>
        <div class="rw" style="justify-content: flex-end">
          <button type="button" class="bt bg" (click)="showLockConfirm.set(false)">Hủy</button>
          <button type="button" class="bt bd" [disabled]="actionBusy()" (click)="confirmLockAccount()">
            {{ actionBusy() ? 'Đang khóa...' : 'Khóa tài khoản' }}
          </button>
        </div>
      </app-modal-dialog>
    }
  `,
})
export class ResidentDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly residentService = inject(ResidentService);
  private readonly toast = inject(ToastService);

  readonly residentId = signal('');
  readonly resident = signal<ResidentDetailResponse | null>(null);
  readonly loading = signal(true);
  readonly errorMsg = signal('');

  readonly showEditModal = signal(false);
  readonly showResetPwModal = signal(false);
  readonly showLockConfirm = signal(false);
  readonly actionBusy = signal(false);
  readonly resetPasswordResult = signal<string | null>(null);
  readonly moveOutTarget = signal<MoveOutTarget | null>(null);

  tempPasswordInput = '';

  readonly fmtDate = formatDate;
  readonly fmtDateTime = formatDateTime;
  readonly fmtRole = formatRoleOrRelation;

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id') || '';
      this.residentId.set(id);
      if (id) {
        this.load();
      }
    });
  }

  load(): void {
    const id = this.residentId();
    if (!id) return;
    this.loading.set(true);
    this.errorMsg.set('');
    this.residentService.getResidentDetail(id).subscribe({
      next: (res) => {
        this.resident.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(extractApiErrorMessage(err));
      },
    });
  }

  genderLabel(g: NonNullable<ResidentDetailResponse['gender']>): string {
    return GENDER_LABELS[g] ?? g;
  }

  endReasonLabel(r: NonNullable<ResidentDetailResponse['residencyHistory'][number]['endReason']>): string {
    return END_REASON_LABELS[r] ?? r;
  }

  housematesText(
    list: NonNullable<ResidentDetailResponse['currentResidency']>['housemates']
  ): string {
    return list.map((h) => h.fullName).join(', ');
  }

  openMoveOut(): void {
    const r = this.resident();
    const cur = r?.currentResidency;
    if (!r || !cur) return;
    this.moveOutTarget.set({
      residencyId: cur.residencyId,
      residentId: r.id,
      fullName: r.fullName,
      role: cur.role,
      relationLabel: formatRoleOrRelation(cur.role, cur.relation),
      apartmentId: cur.apartment.id,
      apartmentCode: cur.apartment.code,
    });
  }

  openResetPassword(): void {
    this.tempPasswordInput = generateTemporaryPassword();
    this.resetPasswordResult.set(null);
    this.showResetPwModal.set(true);
  }

  randomizeTempPw(): void {
    this.tempPasswordInput = generateTemporaryPassword();
  }

  confirmResetPassword(): void {
    const r = this.resident();
    if (!r) return;
    this.actionBusy.set(true);
    this.residentService.resetPassword(r.id, this.tempPasswordInput.trim() || null).subscribe({
      next: (res) => {
        this.actionBusy.set(false);
        this.resetPasswordResult.set(res.temporaryPassword);
        this.toast.success('Đã đặt lại mật khẩu thành công.');
        this.load();
      },
      error: (err) => {
        this.actionBusy.set(false);
        this.toast.error(extractApiErrorMessage(err));
      },
    });
  }

  confirmLockAccount(): void {
    const r = this.resident();
    if (!r) return;
    this.actionBusy.set(true);
    this.residentService.lockAccount(r.id).subscribe({
      next: () => {
        this.actionBusy.set(false);
        this.showLockConfirm.set(false);
        this.toast.success('Đã khóa tài khoản cư dân.');
        this.load();
      },
      error: (err) => {
        this.actionBusy.set(false);
        this.toast.error(extractApiErrorMessage(err));
      },
    });
  }
}
