import { Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  standalone: true,
  template: `
    @if (total() > 0) {
      <div class="rw sp pg-row">
        <p class="mu">
          Hiển thị {{ startItem() }} đến {{ endItem() }} trên {{ total() }} {{ unit() }}
        </p>
        @if (totalPages() > 1) {
          <div class="rw pg-controls">
            <button
              type="button"
              class="bt bg bt-sm"
              [disabled]="pageNumber() <= 1"
              (click)="pageChange.emit(pageNumber() - 1)"
            >
              ← Trước
            </button>
            <span class="mu">Trang {{ pageNumber() }} / {{ totalPages() }}</span>
            <button
              type="button"
              class="bt bg bt-sm"
              [disabled]="pageNumber() >= totalPages()"
              (click)="pageChange.emit(pageNumber() + 1)"
            >
              Sau →
            </button>
          </div>
        }
      </div>
    }
  `,
  styles: [
    `
      .pg-row {
        padding: 4px 2px;
      }
      .pg-controls {
        gap: 8px;
      }
    `,
  ],
})
export class PaginationComponent {
  readonly total = input.required<number>();
  readonly pageNumber = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly itemCount = input<number | null>(null);
  readonly unit = input<string>('bản ghi');
  readonly pageChange = output<number>();

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  readonly startItem = computed(() =>
    this.total() === 0 ? 0 : (this.pageNumber() - 1) * this.pageSize() + 1
  );
  readonly endItem = computed(() => {
    const count = this.itemCount();
    if (count !== null && count !== undefined) {
      return Math.min(this.total(), this.startItem() + Math.max(0, count - 1));
    }
    return Math.min(this.total(), this.pageNumber() * this.pageSize());
  });
}
