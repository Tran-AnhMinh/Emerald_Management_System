import { Component, booleanAttribute, input, output } from '@angular/core';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  template: `
    <div
      class="cd stat-card"
      [class.compact]="compact()"
      [class.interactive]="clickable()"
      [class.selected]="active()"
      (click)="clickable() && clicked.emit()"
    >
      <span class="mu">{{ label() }}</span>
      <b class="stat-val" [class.stat-lg]="!compact()">{{ value() }}</b>
      @if (subtext()) {
        <span class="mu">{{ subtext() }}</span>
      }
    </div>
  `,
  styles: [
    `
      :host {
        flex: 1;
        min-width: 140px;
        display: flex;
      }
      .stat-card {
        width: 100%;
        gap: 3px;
      }
      .stat-card.compact {
        padding: 12px 14px;
      }
      .stat-val {
        font-size: 22px;
        line-height: 1.2;
      }
      .stat-val.stat-lg {
        font-size: 26px;
      }
      .stat-card.interactive {
        cursor: pointer;
        transition: border-color 0.15s ease, background-color 0.15s ease;
      }
      .stat-card.interactive:hover {
        border-color: var(--em-primary);
      }
      .stat-card.selected {
        border-color: var(--em-primary);
        background: #f5fbf8;
      }
    `,
  ],
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly subtext = input<string>('');
  readonly compact = input(false, { transform: booleanAttribute });
  readonly clickable = input(false, { transform: booleanAttribute });
  readonly active = input(false, { transform: booleanAttribute });
  readonly clicked = output<void>();
}
