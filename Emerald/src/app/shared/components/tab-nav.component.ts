import { Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface TabItem {
  label: string;
  link: string | unknown[];
}

@Component({
  selector: 'app-tab-nav',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="tab-bar">
      @for (tab of tabs(); track tab.label) {
        <a [routerLink]="tab.link" routerLinkActive="active" class="tab-item">
          {{ tab.label }}
        </a>
      }
    </nav>
  `,
  styles: [
    `
      .tab-bar {
        display: flex;
        gap: 0;
        border-bottom: 1px solid var(--em-border);
        overflow-x: auto;
      }
      .tab-item {
        padding: 9px 16px;
        text-decoration: none;
        color: #4d5852;
        border-bottom: 2px solid transparent;
        font-weight: 400;
        white-space: nowrap;
        transition: color 0.12s ease, border-color 0.12s ease;
      }
      .tab-item:hover {
        color: var(--em-primary);
      }
      .tab-item.active {
        color: var(--em-primary);
        border-bottom-color: var(--em-primary);
        font-weight: 600;
      }
    `,
  ],
})
export class TabNavComponent {
  readonly tabs = input.required<TabItem[]>();
}
