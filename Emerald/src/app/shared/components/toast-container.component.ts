import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="toast-stack">
      @for (t of toastService.toasts(); track t.id) {
        <div class="toast-item" [class]="t.type" (click)="toastService.dismiss(t.id)">
          <span>{{ t.text }}</span>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-stack {
        position: fixed;
        right: 20px;
        bottom: 20px;
        z-index: 2000;
        display: flex;
        flex-direction: column;
        gap: 8px;
        max-width: 380px;
      }
      .toast-item {
        padding: 11px 15px;
        border-radius: 10px;
        font-size: 13.5px;
        font-weight: 500;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);
        cursor: pointer;
        background: #fff;
        border: 1px solid var(--em-border);
        color: var(--em-text);
      }
      .toast-item.success {
        background: #e4f3ed;
        border-color: #b9ddcc;
        color: #0f6b52;
      }
      .toast-item.error {
        background: #fde8e6;
        border-color: #e2b8b3;
        color: #9c2f25;
      }
    `,
  ],
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
