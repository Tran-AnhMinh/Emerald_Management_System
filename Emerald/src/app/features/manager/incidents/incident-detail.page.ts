import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  INCIDENT_CANCEL_REASON_LABELS,
  INCIDENT_CHANNEL_LABELS,
  IncidentCancelReason,
  IncidentDetailResponse,
  extractApiErrorMessage,
} from '../../../core/models/api.models-barrel';
import { IncidentService } from '../../../core/services/incident.service';
import { ToastService } from '../../../core/services/toast.service';
import { AttachmentGalleryComponent } from '../../../shared/components/attachment-gallery.component';
import { IncidentTimelineComponent } from '../../../shared/components/incident-timeline.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-incident-detail-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    StatusBadgeComponent,
    AttachmentGalleryComponent,
    IncidentTimelineComponent,
  ],
  template: `
    @if (errorMsg()) {
      <div class="nt nt-error">{{ errorMsg() }}</div>
    }

    @if (loading() && !incident()) {
      <div class="cd"><div class="empty-state">Đang tải chi tiết sự cố...</div></div>
    } @else if (incident(); as inc) {
      <div style="max-width: 880px; display: flex; flex-direction: column; gap: 16px">
        <app-page-header
          [title]="inc.title"
          backLink="/manager/incidents"
          backLabel="Danh sách sự cố"
        >
          <app-status-badge badge kind="incident" [value]="inc.status" />
        </app-page-header>

        <div class="cd">
          <div class="gr">
            <div class="f">
              <span class="lb">Khu vực</span>
              <span>{{ inc.tower.name }} · {{ inc.area }}</span>
            </div>
            <div class="f">
              <span class="lb">Người báo</span>
              <span>
                {{ inc.reporterName || inc.reporter?.fullName }} ·
                <a [routerLink]="['/manager/apartments', inc.apartment.id]">{{ inc.apartment.code }}</a>
                · {{ channelText(inc.channel) }}
              </span>
            </div>
          </div>

          <div class="gr">
            <div class="f">
              <span class="lb">
                Người phụ trách {{ inc.status === 'ACKNOWLEDGED' ? '*' : '' }}
              </span>
              @if (inc.status === 'ACKNOWLEDGED') {
                <input
                  class="i"
                  [(ngModel)]="assigneeInput"
                  placeholder="Nhập tên nhân viên hoặc nhà thầu"
                />
              } @else if (inc.status === 'IN_PROGRESS') {
                <div class="rw">
                  <input
                    class="i"
                    style="flex: 1"
                    [(ngModel)]="assigneeInput"
                    placeholder="Tên người phụ trách"
                  />
                  @if (assigneeInput.trim() !== (inc.assigneeName || '')) {
                    <button
                      type="button"
                      class="bt bg bt-sm"
                      [disabled]="busy()"
                      (click)="saveAssignee()"
                    >
                      Lưu
                    </button>
                  }
                </div>
              } @else {
                <span>{{ inc.assigneeName || 'Chưa phân công' }}</span>
              }
            </div>

            <div class="f">
              <span class="lb">Mô tả</span>
              <p>{{ inc.description || '—' }}</p>
            </div>
          </div>

          <app-attachment-gallery [attachments]="inc.attachments" />
        </div>

        <div class="cd">
          <h2>Tiến độ</h2>
          <app-incident-timeline
            [timeline]="inc.timeline"
            [currentStatus]="inc.status"
            [showActor]="true"
          />
        </div>

        <!-- STATE 1: MỚI -->
        @if (inc.status === 'NEW') {
          <div class="cd">
            <h2>Tiếp nhận yêu cầu</h2>
            <p class="mu">
              Xác nhận Ban quản lý đã nhận yêu cầu. Cư dân sẽ thấy trạng thái Đã tiếp nhận.
            </p>
            <button
              type="button"
              class="bt"
              style="align-self: flex-start"
              [disabled]="busy()"
              (click)="acknowledge()"
            >
              {{ busy() ? 'Đang tiếp nhận...' : 'Tiếp nhận yêu cầu' }}
            </button>
          </div>
        }

        <!-- STATE 2: ĐÃ TIẾP NHẬN -->
        @if (inc.status === 'ACKNOWLEDGED') {
          <div class="cd">
            <h2>Bắt đầu xử lý</h2>
            <p class="mu">Cần có người phụ trách trước khi chuyển sang Đang xử lý.</p>
            <button
              type="button"
              class="bt"
              style="align-self: flex-start"
              [disabled]="busy()"
              (click)="startProcessing()"
            >
              {{ busy() ? 'Đang lưu...' : 'Bắt đầu xử lý' }}
            </button>
          </div>
        }

        <!-- STATE 3: ĐANG XỬ LÝ -->
        @if (inc.status === 'IN_PROGRESS') {
          <div class="cd">
            <h2>Cập nhật trạng thái</h2>
            <div class="f">
              <span class="lb">Ghi chú kết quả xử lý</span>
              <textarea
                class="i"
                rows="2"
                [(ngModel)]="resultNoteInput"
                placeholder="Ví dụ: đã thay bóng đèn mới"
              ></textarea>
            </div>
            <div class="rw">
              <button type="button" class="bt" [disabled]="busy()" (click)="complete()">
                Hoàn thành
              </button>
              <button type="button" class="bt bg" [disabled]="busy()" (click)="revert()">
                Quay lại Đã tiếp nhận
              </button>
            </div>
          </div>
        }

        <!-- STATE 4: ĐÃ ĐÓNG -->
        @if (inc.status === 'CLOSED') {
          <div class="cd">
            <h2>Kết quả xử lý</h2>
            <div class="f">
              <span class="lb">Ghi chú của Ban quản lý</span>
              <span>{{ inc.resultNote || 'Đã xử lý hoàn tất.' }}</span>
            </div>
          </div>
          <div class="nt">Chỉ xem. Yêu cầu đã hoàn tất.</div>
        }

        <!-- STATE 5: ĐÃ HỦY -->
        @if (inc.status === 'CANCELLED') {
          <div class="cd">
            <h2>Thông tin hủy</h2>
            <div class="gr">
              <div class="f">
                <span class="lb">Lý do hủy</span>
                <span>{{ cancelReasonText(inc.cancellation?.reason) }}</span>
              </div>
              <div class="f">
                <span class="lb">Hủy bởi</span>
                <span>
                  {{
                    inc.cancellation?.cancelledBy === 'RESIDENT'
                      ? 'Cư dân tự hủy'
                      : 'Ban quản lý' +
                        (inc.cancellation?.cancelledByName
                          ? ' (' + inc.cancellation!.cancelledByName + ')'
                          : '')
                  }}
                </span>
              </div>
            </div>
            @if (inc.cancellation?.note) {
              <div class="f">
                <span class="lb">Ghi chú</span>
                <span>{{ inc.cancellation!.note }}</span>
              </div>
            }
          </div>
          <div class="nt">Chỉ xem. Yêu cầu đã hủy, không xử lý tiếp.</div>
        }

        <!-- KHỐI HỦY YÊU CẦU (NEW, ACKNOWLEDGED, IN_PROGRESS) -->
        @if (inc.status === 'NEW' || inc.status === 'ACKNOWLEDGED' || inc.status === 'IN_PROGRESS') {
          <div class="cd cd-danger">
            <h2>Hủy yêu cầu</h2>
            <p class="mu">
              Chỉ dùng khi gửi nhầm, trùng hoặc ngoài phạm vi. Cư dân sẽ thấy lý do. Không hủy được khi đã đóng.
            </p>
            <div class="rw" style="align-items: flex-end">
              <div class="f">
                <span class="lb">Lý do hủy</span>
                <select class="i" [(ngModel)]="cancelReason">
                  @for (opt of cancelReasonOptions; track opt.value) {
                    <option [value]="opt.value">{{ opt.label }}</option>
                  }
                </select>
              </div>
              @if (cancelReason === 'OTHER') {
                <div class="f">
                  <span class="lb">Ghi chú lý do *</span>
                  <input class="i" [(ngModel)]="cancelNote" placeholder="Nhập lý do hủy" />
                </div>
              }
              <button type="button" class="bt bd" [disabled]="busy()" (click)="cancelIncident()">
                Hủy yêu cầu
              </button>
            </div>
          </div>
        }
      </div>
    }
  `,
})
export class IncidentDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly incidentService = inject(IncidentService);
  private readonly toast = inject(ToastService);

  readonly incidentId = signal('');
  readonly incident = signal<IncidentDetailResponse | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly errorMsg = signal('');

  assigneeInput = '';
  resultNoteInput = '';
  cancelReason: IncidentCancelReason = 'MISTAKE';
  cancelNote = '';

  readonly cancelReasonOptions: { value: IncidentCancelReason; label: string }[] = [
    { value: 'MISTAKE', label: INCIDENT_CANCEL_REASON_LABELS.MISTAKE },
    { value: 'DUPLICATE', label: INCIDENT_CANCEL_REASON_LABELS.DUPLICATE },
    { value: 'OUT_OF_SCOPE', label: INCIDENT_CANCEL_REASON_LABELS.OUT_OF_SCOPE },
    { value: 'OTHER', label: INCIDENT_CANCEL_REASON_LABELS.OTHER },
  ];

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id') || '';
      this.incidentId.set(id);
      if (id) {
        this.load();
      }
    });
  }

  load(): void {
    const id = this.incidentId();
    if (!id) return;
    this.loading.set(true);
    this.errorMsg.set('');
    this.incidentService.getIncidentDetail(id).subscribe({
      next: (res) => {
        this.applyResponse(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(extractApiErrorMessage(err));
      },
    });
  }

  private applyResponse(res: IncidentDetailResponse): void {
    this.incident.set(res);
    this.assigneeInput = res.assigneeName || '';
  }

  channelText(ch: IncidentDetailResponse['channel']): string {
    return INCIDENT_CHANNEL_LABELS[ch] ?? ch;
  }

  cancelReasonText(r: IncidentCancelReason | null | undefined): string {
    if (!r) return 'Không nêu lý do';
    return INCIDENT_CANCEL_REASON_LABELS[r] ?? r;
  }

  acknowledge(): void {
    const inc = this.incident();
    if (!inc) return;
    this.busy.set(true);
    this.incidentService.acknowledge(inc.id).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.applyResponse(res);
        this.toast.success('Đã tiếp nhận yêu cầu sự cố.');
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(extractApiErrorMessage(err));
      },
    });
  }

  startProcessing(): void {
    const inc = this.incident();
    if (!inc) return;
    if (!this.assigneeInput.trim()) {
      this.toast.error('Vui lòng nhập người phụ trách trước khi bắt đầu xử lý.');
      return;
    }
    this.busy.set(true);
    this.incidentService.start(inc.id, this.assigneeInput.trim()).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.applyResponse(res);
        this.toast.success('Đã chuyển sang trạng thái Đang xử lý.');
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(extractApiErrorMessage(err));
      },
    });
  }

  saveAssignee(): void {
    const inc = this.incident();
    if (!inc || !this.assigneeInput.trim()) return;
    this.busy.set(true);
    this.incidentService.changeAssignee(inc.id, this.assigneeInput.trim()).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.applyResponse(res);
        this.toast.success('Đã cập nhật người phụ trách.');
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(extractApiErrorMessage(err));
      },
    });
  }

  complete(): void {
    const inc = this.incident();
    if (!inc) return;
    this.busy.set(true);
    this.incidentService.complete(inc.id, this.resultNoteInput.trim() || null).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.applyResponse(res);
        this.toast.success('Đã hoàn thành xử lý sự cố.');
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(extractApiErrorMessage(err));
      },
    });
  }

  revert(): void {
    const inc = this.incident();
    if (!inc) return;
    this.busy.set(true);
    this.incidentService.revert(inc.id).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.applyResponse(res);
        this.toast.success('Đã chuyển về trạng thái Đã tiếp nhận.');
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(extractApiErrorMessage(err));
      },
    });
  }

  cancelIncident(): void {
    const inc = this.incident();
    if (!inc) return;
    if (this.cancelReason === 'OTHER' && !this.cancelNote.trim()) {
      this.toast.error('Vui lòng nhập ghi chú khi chọn lý do hủy là Khác.');
      return;
    }
    this.busy.set(true);
    this.incidentService
      .cancel(inc.id, this.cancelReason, this.cancelNote.trim() || null)
      .subscribe({
        next: (res) => {
          this.busy.set(false);
          this.applyResponse(res);
          this.toast.success('Đã hủy yêu cầu sự cố.');
        },
        error: (err) => {
          this.busy.set(false);
          this.toast.error(extractApiErrorMessage(err));
        },
      });
  }
}
