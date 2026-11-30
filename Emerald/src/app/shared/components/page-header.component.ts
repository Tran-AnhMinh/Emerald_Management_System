import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="ph-wrap">
      @if (backLink()) {
        <a [routerLink]="backLink()" class="back-link">← {{ backLabel() }}</a>
      }
      <div class="rw sp ph-row">
        <div>
          <div class="rw title-row">
            <h1>{{ title() }}</h1>
            <ng-content select="[badge]" />
          </div>
          @if (subtitle()) {
            <p class="mu ph-sub">{{ subtitle() }}</p>
          }
        </div>
        <div class="rw">
          <ng-content select="[actions]" />
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .ph-wrap {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .back-link {
        color: var(--em-primary);
        font-size: 13px;
        font-weight: 500;
        align-self: flex-start;
      }
      .title-row {
        gap: 10px;
      }
      .ph-sub {
        margin-top: 2px;
      }
    `,
  ],
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly backLink = input<string | unknown[] | null>(null);
  readonly backLabel = input<string>('Quay lại');
}
