import { Component, HostListener, input, output } from '@angular/core';

@Component({
  selector: 'app-modal-dialog',
  standalone: true,
  template: `
    @if (open()) {
      <div class="modal-backdrop" (click)="onBackdropClick($event)">
        <div class="modal-panel" [style.max-width.px]="maxWidth()" role="dialog" aria-modal="true">
          <div class="modal-header">
            <div>
              <h1>{{ title() }}</h1>
              @if (subtitle()) {
                <p class="mu modal-sub">{{ subtitle() }}</p>
              }
            </div>
            <button type="button" class="close-btn" aria-label="Đóng" (click)="closed.emit()">✕</button>
          </div>
          <div class="modal-body">
            <ng-content />
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(20, 30, 26, 0.42);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        z-index: 1000;
        overflow-y: auto;
      }
      .modal-panel {
        width: 100%;
        max-height: calc(100vh - 40px);
        overflow-y: auto;
        background: var(--em-bg);
        border: 1px solid var(--em-border);
        border-radius: 14px;
        padding: 26px 30px;
        box-shadow: 0 18px 48px rgba(0, 0, 0, 0.18);
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
      }
      .modal-sub {
        margin-top: 3px;
      }
      .close-btn {
        border: 0;
        background: transparent;
        color: var(--em-muted);
        font-size: 16px;
        cursor: pointer;
        padding: 4px 6px;
        border-radius: 6px;
      }
      .close-btn:hover {
        background: #ece9df;
        color: var(--em-text);
      }
      .modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
    `,
  ],
})
export class ModalDialogComponent {
  readonly open = input<boolean>(false);
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly maxWidth = input<number>(600);
  readonly closed = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }
}
