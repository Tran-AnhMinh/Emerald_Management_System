import { Component, computed, input } from '@angular/core';
import {
  INCIDENT_TIMELINE_LABELS,
  IncidentStatus,
  IncidentTimelineItem,
  formatTimelineDate,
} from '../../core/models/api.models-barrel';

interface RenderedStep {
  text: string;
  dimmed: boolean;
}

const STANDARD_STEPS: IncidentStatus[] = ['NEW', 'ACKNOWLEDGED', 'IN_PROGRESS', 'CLOSED'];

@Component({
  selector: 'app-incident-timeline',
  standalone: true,
  template: `
    <div class="tl">
      @for (step of steps(); track $index) {
        <div [class.o]="step.dimmed">{{ step.text }}</div>
      }
    </div>
  `,
  styles: [
    `
      .tl {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .tl div {
        padding-left: 14px;
        border-left: 2px solid #cfe5db;
        font-size: 13.5px;
      }
      .tl .o {
        border-color: var(--em-border);
        color: #6f6a60;
      }
    `,
  ],
})
export class IncidentTimelineComponent {
  readonly timeline = input<IncidentTimelineItem[]>([]);
  readonly currentStatus = input.required<IncidentStatus>();
  readonly showActor = input<boolean>(true);

  readonly steps = computed<RenderedStep[]>(() => {
    const events = this.timeline() ?? [];
    const status = this.currentStatus();
    const rendered: RenderedStep[] = [];

    for (const ev of events) {
      const label = INCIDENT_TIMELINE_LABELS[ev.status] ?? ev.status;
      const parts = [label];
      if (ev.at) {
        parts.push(formatTimelineDate(ev.at));
      }
      if (ev.status === 'IN_PROGRESS' && ev.assigneeName) {
        parts.push(ev.assigneeName);
      } else if (this.showActor() && ev.actorName) {
        parts.push(ev.actorName);
      }
      rendered.push({ text: parts.join(' · '), dimmed: false });
    }

    if (status !== 'CANCELLED' && status !== 'CLOSED') {
      const currentIdx = STANDARD_STEPS.indexOf(status);
      for (let i = currentIdx + 1; i < STANDARD_STEPS.length; i++) {
        const upcoming = STANDARD_STEPS[i];
        rendered.push({
          text: INCIDENT_TIMELINE_LABELS[upcoming],
          dimmed: true,
        });
      }
    }

    return rendered;
  });
}
