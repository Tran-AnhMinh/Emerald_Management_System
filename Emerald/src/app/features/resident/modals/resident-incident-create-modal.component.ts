import { Component, OnChanges, SimpleChanges, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ResidentIncidentDetailResponse,
  extractApiErrorMessage,
} from '../../../core/models/api.models-barrel';
import { ResidentPortalService } from '../../../core/services/resident-portal.service';
import { FileDropzoneComponent } from '../../../shared/components/file-dropzone.component';
import { ModalDialogComponent } from '../../../shared/components/modal-dialog.component';

@Component({
  selector: 'app-resident-incident-create-modal',
  standalone: true,
  imports: [FormsModule, ModalDialogComponent, FileDropzoneComponent],
  template: `
    <app-modal-dialog
      [open]="open()"
      title="Gửi yêu cầu mới"
      subtitle="Ban quản lý sẽ tiếp nhận và cập nhật tiến độ cho bạn."
      [maxWidth]="560"
      (closed)="closed.emit()"
    >
      @if (errorMsg()) {
        <div class="nt nt-error">{{ errorMsg() }}</div>
      }

      <div class="nt">
        Chỉ gửi sự cố ở khu vực chung và dịch vụ vận hành của tòa nhà. Sự cố trong căn hộ do chủ hộ tự xử lý.
      </div>

      <form (ngSubmit)="submit()" class="form-col">
        <div class="f">
          <span class="lb">Tiêu đề *</span>
          <input class="i" name="title" [(ngModel)]="title" required />
        </div>

        <div class="f">
          <span class="lb">Khu vực / hạng mục *</span>
          <input
            class="i"
            name="area"
            [(ngModel)]="area"
            placeholder="Ví dụ: hành lang tầng 12, thang máy số 2"
            required
          />
        </div>

        <div class="f">
          <span class="lb">Mô tả *</span>
          <textarea class="i" rows="3" name="description" [(ngModel)]="description" required></textarea>
        </div>

        <div class="f">
          <span class="lb">Ảnh đính kèm</span>
          <app-file-dropzone (filesChange)="files = $event" />
        </div>

        <div class="rw" style="justify-content: flex-end">
          <button type="button" class="bt bg" (click)="closed.emit()">Hủy</button>
          <button type="submit" class="bt" [disabled]="submitting()">
            {{ submitting() ? 'Đang gửi...' : 'Gửi yêu cầu' }}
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
        gap: 14px;
      }
    `,
  ],
})
export class ResidentIncidentCreateModalComponent implements OnChanges {
  private readonly portalService = inject(ResidentPortalService);

  readonly open = input<boolean>(false);
  readonly closed = output<void>();
  readonly created = output<ResidentIncidentDetailResponse>();

  readonly submitting = signal(false);
  readonly errorMsg = signal('');

  title = '';
  area = '';
  description = '';
  files: File[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] && this.open()) {
      this.errorMsg.set('');
      this.title = '';
      this.area = '';
      this.description = '';
      this.files = [];
    }
  }

  submit(): void {
    this.errorMsg.set('');
    if (!this.title.trim() || !this.area.trim() || !this.description.trim()) {
      this.errorMsg.set('Vui lòng nhập đầy đủ Tiêu đề, Khu vực và Mô tả sự cố.');
      return;
    }

    this.submitting.set(true);
    this.portalService
      .createIncident({
        title: this.title.trim(),
        area: this.area.trim(),
        description: this.description.trim(),
        files: this.files,
      })
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          this.created.emit(res);
          this.closed.emit();
        },
        error: (err) => {
          this.submitting.set(false);
          this.errorMsg.set(extractApiErrorMessage(err));
        },
      });
  }
}
