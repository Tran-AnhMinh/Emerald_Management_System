import { Component, OnChanges, SimpleChanges, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ApartmentListItem,
  ApartmentResidencyItem,
  IncidentChannel,
  IncidentDetailResponse,
  RESIDENCY_RELATION_LABELS,
  extractApiErrorMessage,
} from '../../../core/models/api.models-barrel';
import { ApartmentService } from '../../../core/services/apartment.service';
import { IncidentService } from '../../../core/services/incident.service';
import { ToastService } from '../../../core/services/toast.service';
import { FileDropzoneComponent } from '../../../shared/components/file-dropzone.component';
import { ModalDialogComponent } from '../../../shared/components/modal-dialog.component';

@Component({
  selector: 'app-incident-manager-create-modal',
  standalone: true,
  imports: [FormsModule, ModalDialogComponent, FileDropzoneComponent],
  template: `
    <app-modal-dialog
      [open]="open()"
      title="Tạo yêu cầu thay cư dân"
      subtitle="Dùng khi cư dân báo qua điện thoại hoặc trực tiếp. Yêu cầu vào thẳng trạng thái Đã tiếp nhận."
      [maxWidth]="640"
      (closed)="closed.emit()"
    >
      @if (errorMsg()) {
        <div class="nt nt-error">{{ errorMsg() }}</div>
      }

      <form (ngSubmit)="submit()" class="form-col">
        <div class="gr">
          <div class="f">
            <span class="lb">Căn hộ của người báo *</span>
            <select
              class="i"
              name="apartmentId"
              [(ngModel)]="apartmentId"
              (ngModelChange)="onApartmentChange($event)"
              required
            >
              @for (apt of apartments(); track apt.id) {
                <option [value]="apt.id">
                  {{ apt.code }} · {{ apt.tower.name }}, tầng {{ apt.floor }}
                </option>
              }
            </select>
          </div>

          <div class="f">
            <span class="lb">Kênh tiếp nhận *</span>
            <select class="i" name="channel" [(ngModel)]="channel">
              <option value="PHONE">Điện thoại</option>
              <option value="IN_PERSON">Trực tiếp</option>
              <option value="OTHER">Khác</option>
            </select>
          </div>
        </div>

        <div class="f">
          <span class="lb">Người báo *</span>
          <select class="i" name="reporterChoice" [(ngModel)]="reporterChoice">
            @for (r of residencies(); track r.resident.id) {
              <option [value]="r.resident.id">
                {{ r.resident.fullName }} · {{ roleText(r) }}
              </option>
            }
            <option value="__CUSTOM__">Khác (nhập tên)</option>
          </select>
        </div>

        @if (reporterChoice === '__CUSTOM__') {
          <div class="f">
            <span class="lb">Tên người báo *</span>
            <input
              class="i"
              name="customReporterName"
              [(ngModel)]="customReporterName"
              placeholder="Nhập họ tên người báo"
              required
            />
          </div>
        }

        <div class="f">
          <span class="lb">Khu vực / hạng mục *</span>
          <input
            class="i"
            name="area"
            [(ngModel)]="area"
            placeholder="Ví dụ: Hành lang tầng 12, Thang máy số 2"
            required
          />
        </div>

        <div class="f">
          <span class="lb">Tiêu đề *</span>
          <input
            class="i"
            name="title"
            [(ngModel)]="title"
            placeholder="Ví dụ: Đèn hành lang tầng 12 hỏng"
            required
          />
        </div>

        <div class="f">
          <span class="lb">Mô tả</span>
          <textarea
            class="i"
            rows="3"
            name="description"
            [(ngModel)]="description"
            placeholder="Mô tả chi tiết tình trạng sự cố"
          ></textarea>
        </div>

        <div class="f">
          <span class="lb">Ảnh đính kèm</span>
          <app-file-dropzone (filesChange)="files = $event" />
        </div>

        <div class="rw" style="justify-content: flex-end">
          <button type="button" class="bt bg" (click)="closed.emit()">Hủy</button>
          <button type="submit" class="bt" [disabled]="submitting()">
            {{ submitting() ? 'Đang tạo...' : 'Tạo yêu cầu' }}
          </button>
        </div>
      </form>
    </app-modal-dialog>
  `,
  styles: [
    `
      .form-col {
        display: flex;
        flex-direction: column;
        gap: 13px;
      }
    `,
  ],
})
export class IncidentManagerCreateModalComponent implements OnChanges {
  private readonly apartmentService = inject(ApartmentService);
  private readonly incidentService = inject(IncidentService);
  private readonly toast = inject(ToastService);

  readonly open = input<boolean>(false);
  readonly preselectedApartmentId = input<string | null>(null);
  readonly closed = output<void>();
  readonly created = output<IncidentDetailResponse>();

  readonly apartments = signal<ApartmentListItem[]>([]);
  readonly residencies = signal<ApartmentResidencyItem[]>([]);
  readonly submitting = signal(false);
  readonly errorMsg = signal('');

  apartmentId = '';
  channel: Exclude<IncidentChannel, 'PORTAL'> = 'PHONE';
  reporterChoice = '__CUSTOM__';
  customReporterName = '';
  area = '';
  title = '';
  description = '';
  files: File[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] && this.open()) {
      this.errorMsg.set('');
      this.channel = 'PHONE';
      this.customReporterName = '';
      this.area = '';
      this.title = '';
      this.description = '';
      this.files = [];

      this.apartmentService.getApartments({ pageSize: 100 }).subscribe({
        next: (res) => {
          const list = res.items ?? [];
          this.apartments.set(list);
          const pre = this.preselectedApartmentId();
          const initialId = pre && list.some((a) => a.id === pre) ? pre : list[0]?.id ?? '';
          this.apartmentId = initialId;
          if (initialId) {
            this.onApartmentChange(initialId);
          }
        },
        error: (err) => this.errorMsg.set(extractApiErrorMessage(err)),
      });
    }
  }

  onApartmentChange(aptId: string): void {
    if (!aptId) return;
    this.apartmentService.getApartmentResidencies(aptId, true).subscribe({
      next: (res) => {
        const list = res.items ?? [];
        this.residencies.set(list);
        this.reporterChoice = list.length > 0 ? list[0].resident.id : '__CUSTOM__';
      },
      error: () => {
        this.residencies.set([]);
        this.reporterChoice = '__CUSTOM__';
      },
    });
  }

  roleText(r: ApartmentResidencyItem): string {
    if (r.role === 'HEAD') return 'Chủ hộ';
    return r.relation ? RESIDENCY_RELATION_LABELS[r.relation] : 'Thành viên';
  }

  submit(): void {
    this.errorMsg.set('');
    if (!this.apartmentId || !this.area.trim() || !this.title.trim()) {
      this.errorMsg.set('Vui lòng nhập đầy đủ Căn hộ, Khu vực và Tiêu đề sự cố.');
      return;
    }

    const isCustom = this.reporterChoice === '__CUSTOM__';
    if (isCustom && !this.customReporterName.trim()) {
      this.errorMsg.set('Vui lòng nhập tên người báo.');
      return;
    }

    this.submitting.set(true);
    this.incidentService
      .createManagerIncident({
        apartmentId: this.apartmentId,
        reportedBy: isCustom ? null : this.reporterChoice,
        reporterName: isCustom ? this.customReporterName.trim() : null,
        channel: this.channel,
        area: this.area.trim(),
        title: this.title.trim(),
        description: this.description.trim() || null,
        files: this.files,
      })
      .subscribe({
        next: (inc) => {
          this.submitting.set(false);
          this.toast.success('Đã tạo yêu cầu sự cố (trạng thái Đã tiếp nhận).');
          this.created.emit(inc);
          this.closed.emit();
        },
        error: (err) => {
          this.submitting.set(false);
          this.errorMsg.set(extractApiErrorMessage(err));
        },
      });
  }
}
