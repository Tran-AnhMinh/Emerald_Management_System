import { Component, computed, input } from '@angular/core';
import {
  ACCOUNT_STATUS_LABELS,
  APARTMENT_STATUS_LABELS,
  AccountStatus,
  ApartmentStatus,
  INCIDENT_CANCEL_REASON_LABELS,
  INCIDENT_STATUS_LABELS,
  INVOICE_STATUS_LABELS,
  IncidentCancelReason,
  IncidentStatus,
  InvoiceDisplayStatus,
  InvoiceStatus,
  VEHICLE_STATUS_LABELS,
  VehicleStatus,
  formatDate,
} from '../../core/models/api.models-barrel';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    @if (badge().isPlainText) {
      <span class="mu">{{ badge().label }}</span>
    } @else {
      <span class="tg" [class]="badge().cssClass">{{ badge().label }}</span>
    }
  `,
})
export class StatusBadgeComponent {
  readonly kind = input<
    'apartment' | 'invoice' | 'incident' | 'account' | 'vehicle' | 'role' | 'custom'
  >('custom');
  readonly value = input<string | null | undefined>('');
  readonly extra = input<string | null | undefined>(null);
  readonly customClass = input<'n' | 'a' | 'p' | 'w' | 'c' | 'x'>('x');

  readonly badge = computed(() => {
    const k = this.kind();
    const val = this.value() || '';
    const ext = this.extra();

    if (k === 'apartment') {
      const label = APARTMENT_STATUS_LABELS[val as ApartmentStatus] ?? val;
      const cssClass = val === 'OCCUPIED' ? 'c' : val === 'REPAIRING' ? 'a' : 'x';
      return { label, cssClass, isPlainText: false };
    }

    if (k === 'invoice') {
      const label = INVOICE_STATUS_LABELS[val as InvoiceDisplayStatus | InvoiceStatus] ?? val;
      const cssClass =
        val === 'PAID' ? 'c' : val === 'OVERDUE' ? 'n' : val === 'PENDING' ? 'w' : 'x';
      return { label, cssClass, isPlainText: false };
    }

    if (k === 'incident') {
      let label = INCIDENT_STATUS_LABELS[val as IncidentStatus] ?? val;
      if (val === 'CANCELLED' && ext && INCIDENT_CANCEL_REASON_LABELS[ext as IncidentCancelReason]) {
        label = `${label} · ${INCIDENT_CANCEL_REASON_LABELS[ext as IncidentCancelReason].toLowerCase()}`;
      }
      const cssClass =
        val === 'NEW'
          ? 'n'
          : val === 'ACKNOWLEDGED'
            ? 'a'
            : val === 'IN_PROGRESS'
              ? 'p'
              : val === 'CLOSED'
                ? 'c'
                : 'x';
      return { label, cssClass, isPlainText: false };
    }

    if (k === 'account') {
      const label = ACCOUNT_STATUS_LABELS[val as AccountStatus] ?? val;
      if (val === 'NONE' || !val) {
        return { label: 'Không có', cssClass: 'x', isPlainText: true };
      }
      const cssClass = val === 'ACTIVE' ? 'c' : 'n';
      return { label, cssClass, isPlainText: false };
    }

    if (k === 'vehicle') {
      let label = VEHICLE_STATUS_LABELS[val as VehicleStatus] ?? val;
      if (val === 'REVOKED' && ext) {
        label = `Đã thu hồi ${formatDate(ext)}`;
      }
      const cssClass = val === 'ACTIVE' ? 'c' : 'x';
      return { label, cssClass, isPlainText: false };
    }

    if (k === 'role') {
      if (val === 'HEAD') {
        return { label: 'Chủ hộ', cssClass: 'c', isPlainText: false };
      }
      return { label: ext || 'Thành viên', cssClass: 'x', isPlainText: true };
    }

    return { label: val, cssClass: this.customClass(), isPlainText: false };
  });
}
