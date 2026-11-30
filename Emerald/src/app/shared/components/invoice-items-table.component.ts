import { Component, computed, input } from '@angular/core';
import {
  FEE_TYPE_LABELS,
  InvoiceLineItem,
  formatVnd,
} from '../../core/models/api.models-barrel';

interface GroupedFeeRow {
  label: string;
  description: string;
  amount: number;
}

@Component({
  selector: 'app-invoice-items-table',
  standalone: true,
  template: `
    <div class="cd">
      <h2>Các khoản phí</h2>
      <table>
        <thead>
          <tr>
            <th>Khoản</th>
            <th>Cách tính</th>
            <th style="text-align: right">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track row.label) {
            <tr>
              <td>{{ row.label }}</td>
              <td class="mu">{{ row.description }}</td>
              <td style="text-align: right">{{ fmt(row.amount) }}</td>
            </tr>
          }
          <tr>
            <td><b>Tổng cộng</b></td>
            <td></td>
            <td style="text-align: right"><b>{{ fmt(totalAmount()) }}</b></td>
          </tr>
        </tbody>
      </table>
    </div>
  `,
})
export class InvoiceItemsTableComponent {
  readonly items = input<InvoiceLineItem[]>([]);
  readonly totalAmount = input<number>(0);

  readonly fmt = formatVnd;

  readonly rows = computed<GroupedFeeRow[]>(() => {
    const raw = this.items() ?? [];
    const result: GroupedFeeRow[] = [];
    const parkingItems = raw.filter(
      (i) => i.feeType === 'PARKING_MOTORBIKE' || i.feeType === 'PARKING_CAR'
    );

    for (const item of raw) {
      if (item.feeType === 'PARKING_MOTORBIKE' || item.feeType === 'PARKING_CAR') {
        continue;
      }
      result.push({
        label: FEE_TYPE_LABELS[item.feeType] ?? item.feeType,
        description:
          item.description ||
          (item.feeType === 'MANAGEMENT' ? 'Chung cho mọi căn hộ' : ''),
        amount: item.amount,
      });
    }

    if (parkingItems.length > 0) {
      const desc = parkingItems.map((p) => p.description).join(', ');
      const amt = parkingItems.reduce((sum, p) => sum + (p.amount || 0), 0);
      result.push({
        label: 'Phí gửi xe',
        description: desc,
        amount: amt,
      });
    }

    return result;
  });
}
