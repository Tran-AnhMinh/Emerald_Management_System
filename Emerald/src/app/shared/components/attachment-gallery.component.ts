import { Component, input, signal } from '@angular/core';
import { IncidentAttachment } from '../../core/models/api.models';

@Component({
  selector: 'app-attachment-gallery',
  standalone: true,
  template: `
    @if (attachments().length > 0) {
      <div class="f">
        <span class="lb">Ảnh đính kèm</span>
        <div class="rw">
          @for (att of attachments(); track att.id; let idx = $index) {
            <button
              type="button"
              class="att-thumb"
              [title]="att.fileName"
              (click)="activeUrl.set(att.url)"
            >
              @if (!brokenIds().has(att.id)) {
                <img
                  [src]="att.url"
                  [alt]="att.fileName"
                  (error)="markBroken(att.id)"
                />
              } @else {
                <span>Ảnh {{ idx + 1 }}</span>
              }
            </button>
          }
        </div>
      </div>
    }

    @if (activeUrl(); as url) {
      <div class="lightbox" (click)="activeUrl.set(null)">
        <img [src]="url" alt="Ảnh đính kèm" />
      </div>
    }
  `,
  styles: [
    `
      .att-thumb {
        width: 110px;
        height: 76px;
        border-radius: 8px;
        border: 1px solid var(--em-border);
        background: #ece8dc;
        color: #5f5a50;
        font-size: 12px;
        padding: 0;
        overflow: hidden;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .att-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .lightbox {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.78);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        z-index: 1200;
        cursor: zoom-out;
      }
      .lightbox img {
        max-width: 92vw;
        max-height: 88vh;
        border-radius: 10px;
        background: #fff;
      }
    `,
  ],
})
export class AttachmentGalleryComponent {
  readonly attachments = input<IncidentAttachment[]>([]);
  readonly activeUrl = signal<string | null>(null);
  readonly brokenIds = signal<Set<string>>(new Set());

  markBroken(id: string): void {
    this.brokenIds.update((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }
}
