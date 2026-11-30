import { Component, OnDestroy, output, signal } from '@angular/core';

interface SelectedFilePreview {
  file: File;
  previewUrl: string;
}

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILES = 5;
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

@Component({
  selector: 'app-file-dropzone',
  standalone: true,
  template: `
    <div class="dz-container">
      <div
        class="dz-box"
        [class.dragging]="isDragging()"
        (dragover)="onDragOver($event)"
        (dragleave)="isDragging.set(false)"
        (drop)="onDrop($event)"
        (click)="fileInput.click()"
      >
        <input
          #fileInput
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          (change)="onFileSelect($event)"
        />
        <span>Kéo thả ảnh vào đây hoặc bấm để chọn ảnh (tối đa 5 ảnh JPEG/PNG/WebP, mỗi ảnh ≤ 5 MB)</span>
      </div>

      @if (errorMsg()) {
        <div class="nt nt-error">{{ errorMsg() }}</div>
      }

      @if (previews().length > 0) {
        <div class="dz-previews">
          @for (item of previews(); track item.previewUrl; let idx = $index) {
            <div class="dz-thumb">
              <img [src]="item.previewUrl" [alt]="item.file.name" />
              <button
                type="button"
                class="dz-remove"
                title="Xóa ảnh"
                (click)="removeAt(idx); $event.stopPropagation()"
              >
                ✕
              </button>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .dz-container {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .dz-box {
        width: 100%;
        min-height: 60px;
        border-radius: 8px;
        border: 1px dashed var(--em-input-border);
        background: #ece8dc;
        color: #5f5a50;
        font-size: 12px;
        padding: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        text-align: center;
        cursor: pointer;
        transition: border-color 0.15s ease, background-color 0.15s ease;
      }
      .dz-box:hover,
      .dz-box.dragging {
        border-color: var(--em-primary);
        background: #e4f0ea;
        color: var(--em-primary);
      }
      .dz-previews {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
      }
      .dz-thumb {
        position: relative;
        width: 96px;
        height: 70px;
        border-radius: 8px;
        overflow: hidden;
        border: 1px solid var(--em-border);
      }
      .dz-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .dz-remove {
        position: absolute;
        top: 4px;
        right: 4px;
        width: 20px;
        height: 20px;
        border: 0;
        border-radius: 999px;
        background: rgba(0, 0, 0, 0.65);
        color: #fff;
        font-size: 11px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
      }
    `,
  ],
})
export class FileDropzoneComponent implements OnDestroy {
  readonly filesChange = output<File[]>();
  readonly previews = signal<SelectedFilePreview[]>([]);
  readonly isDragging = signal(false);
  readonly errorMsg = signal('');

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const list = event.dataTransfer?.files;
    if (list?.length) {
      this.appendFiles(Array.from(list));
    }
  }

  onFileSelect(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    if (inputEl.files?.length) {
      this.appendFiles(Array.from(inputEl.files));
      inputEl.value = '';
    }
  }

  private appendFiles(incoming: File[]): void {
    this.errorMsg.set('');
    const current = [...this.previews()];

    for (const file of incoming) {
      if (current.length >= MAX_FILES) {
        this.errorMsg.set(`Tối đa ${MAX_FILES} ảnh mỗi yêu cầu.`);
        break;
      }
      if (!ALLOWED_MIME.includes(file.type)) {
        this.errorMsg.set(`Ảnh "${file.name}" không đúng định dạng JPEG, PNG hoặc WebP.`);
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        this.errorMsg.set(`Ảnh "${file.name}" vượt quá giới hạn 5 MB.`);
        continue;
      }
      current.push({
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    this.previews.set(current);
    this.filesChange.emit(current.map((p) => p.file));
  }

  removeAt(index: number): void {
    const current = [...this.previews()];
    const [removed] = current.splice(index, 1);
    if (removed) {
      URL.revokeObjectURL(removed.previewUrl);
    }
    this.previews.set(current);
    this.filesChange.emit(current.map((p) => p.file));
  }

  clear(): void {
    for (const p of this.previews()) {
      URL.revokeObjectURL(p.previewUrl);
    }
    this.previews.set([]);
    this.errorMsg.set('');
    this.filesChange.emit([]);
  }

  ngOnDestroy(): void {
    for (const p of this.previews()) {
      URL.revokeObjectURL(p.previewUrl);
    }
  }
}
