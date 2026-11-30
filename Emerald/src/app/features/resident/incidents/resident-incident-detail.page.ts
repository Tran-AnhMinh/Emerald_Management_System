import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  INCIDENT_CANCEL_REASON_LABELS,
  ResidentIncidentDetailResponse,
  extractApiErrorMessage,
} from '../../../core/models/api.models-barrel';
import { ResidentPortalService } from '../../../core/services/resident-portal.service';
import { ToastService } from '../../../core/services/toast.service';
import { AttachmentGalleryComponent } from '../../../shared/components/attachment-gallery.component';
import { IncidentTimelineComponent } from '../../../shared/components/incident-timeline.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { ResidentIncidentCreateModalComponent } from '../modals/resident-incident-create-modal.component';

@Component({
  selector: 'app-resident-incident-detail-page',
  standalone: true,
  imports: [
    PageHeaderComponent,
    StatusBadgeComponent,
    AttachmentGalleryComponent,
    IncidentTimelineComponent,
    ResidentIncidentCreateModalComponent,
  ],
  template: `
    @if (errorMsg()) {
      <div class="nt nt-error">{{ errorMsg() }}</div>
    }

    @if (loading() && !incident()) {
      <div class="cd"><div class="empty-state">Đang tải chi tiết yêu cầu...</div></div>
    } @else if (incident(); as inc) {
      <app-page-header
        [title]="inc.title"
        backLink="/resident/incidents"
        backLabel="Yêu cầu sự cố"
      >
        <app-status-badge badge kind="incident" [value]="inc.status" />
      </app-page-header>

      @if (inc.status === 'CLOSED') {
        <div class="cd">
          <h2>Kết quả xử lý của Ban quản lý</h2>
          <p>{{ inc.resultNote || 'Đã xử lý hoàn tất.' }}</p>
          <p class="mu">Người phụ trách: {{ inc.assigneeName || '—' }}</p>
          <app-incident-timeline
            [timeline]="inc.timeline"
            [currentStatus]="inc.status"
            [showActor]="false"
          />
        </div>

        <div class="cd">
          <div class="gr">
            <div class="f">
              <span class="lb">Khu vực</span>
              <span>{{ inc.area }}</span>
            </div>
            <div class="f">
              <span class="lb">Mô tả ban đầu</span>
              <span>{{ inc.description || '—' }}</span>
            </div>
          </div>
          <app-attachment-gallery [attachments]="inc.attachments" />
        </div>

        <div class="cd">
          <h2>Sự cố vẫn chưa hết?</h2>
          <p class="mu">Gửi yêu cầu mới để Ban quản lý xử lý tiếp.</p>
          <button
            type="button"
            class="bt"
            style="align-self: flex-start"
            (click)="showCreateModal.set(true)"
          >
            Gửi yêu cầu mới
          </button>
        </div>
      } @else {
        <div class="cd">
          <div class="gr">
            <div class="f">
              <span class="lb">Khu vực</span>
              <span>{{ inc.area }}</span>
            </div>
            <div class="f">
              <span class="lb">Người phụ trách</span>
              <span>{{ inc.assigneeName || 'Chưa phân công' }}</span>
            </div>
          </div>
          <div class="f">
            <span class="lb">Mô tả</span>
            <p>{{ inc.description || '—' }}</p>
          </div>
          <app-attachment-gallery [attachments]="inc.attachments" />
        </div>

        <div class="cd">
          <h2>Tiến độ</h2>
          <app-incident-timeline
            [timeline]="inc.timeline"
            [currentStatus]="inc.status"
            [showActor]="false"
          />
        </div>

        @if (inc.status === 'CANCELLED' && inc.cancellation; as c) {
          <div class="cd">
            <h2>Thông tin hủy</h2>
            <div class="gr">
              <div class="f">
                <span class="lb">Hủy bởi</span>
                <span>{{ c.cancelledBy === 'RESIDENT' ? 'Bạn đã tự hủy' : 'Ban quản lý' }}</span>
              </div>
              @if (c.reason) {
                <div class="f">
                  <span class="lb">Lý do</span>
                  <span>{{ cancelReasonLabel(c.reason) }}</span>
                </div>
              }
            </div>
          </div>
        }

        @if (inc.canCancel) {
          <div class="rw">
            <button
              type="button"
              class="bt bd"
              [disabled]="cancelling()"
              (click)="cancelMyIncident()"
            >
              {{ cancelling() ? 'Đang hủy...' : 'Hủy yêu cầu' }}
            </button>
            <p class="mu">Chỉ hủy được khi Ban quản lý chưa tiếp nhận.</p>
          </div>
        }
      }

      <app-resident-incident-create-modal
        [open]="showCreateModal()"
        (closed)="showCreateModal.set(false)"
        (created)="onNewCreated()"
      />
    }
  `,
})
export class ResidentIncidentDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly portalService = inject(ResidentPortalService);
  private readonly toast = inject(ToastService);

  readonly incident = signal<ResidentIncidentDetailResponse | null>(null);
  readonly loading = signal(true);
  readonly cancelling = signal(false);
  readonly errorMsg = signal('');
  readonly showCreateModal = signal(false);

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.load(id);
      }
    });
  }

  private load(id: string): void {
    this.loading.set(true);
    this.errorMsg.set('');
    this.portalService.getIncidentDetail(id).subscribe({
      next: (res) => {
        this.incident.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(extractApiErrorMessage(err));
      },
    });
  }

  cancelReasonLabel(
    r: NonNullable<ResidentIncidentDetailResponse['cancellation']>['reason']
  ): string {
    if (!r) return '—';
    return INCIDENT_CANCEL_REASON_LABELS[r] ?? r;
  }

  cancelMyIncident(): void {
    const inc = this.incident();
    if (!inc) return;
    this.cancelling.set(true);
    this.portalService.cancelIncident(inc.id).subscribe({
      next: (updated) => {
        this.cancelling.set(false);
        this.incident.set(updated);
        this.toast.success('Đã hủy yêu cầu sự cố.');
      },
      error: (err) => {
        this.cancelling.set(false);
        this.toast.error(extractApiErrorMessage(err));
      },
    });
  }

  onNewCreated(): void {
    this.router.navigate(['/resident/incidents'], {
      queryParams: { created: '1' },
    });
  }
}
