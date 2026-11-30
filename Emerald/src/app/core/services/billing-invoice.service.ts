import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  BillingAvailableMonthsResponse,
  BillingPeriodIssueRequest,
  BillingPeriodIssueResponse,
  BillingPeriodPreviewResponse,
  CurrentFeeTariffsResponse,
  InvoiceDetailResponse,
  InvoiceDisplayStatus,
  InvoiceListItem,
  InvoicePayRequest,
  InvoiceSummaryResponse,
  InvoiceVoidRequest,
  PaginatedResponse,
} from '../models/api.models';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class BillingInvoiceService {
  private readonly api = inject(ApiClientService);

  getAvailableMonths(): Observable<BillingAvailableMonthsResponse> {
    return this.api.get<BillingAvailableMonthsResponse>('/manager/billing-periods/available-months');
  }

  getCurrentTariffs(): Observable<CurrentFeeTariffsResponse> {
    return this.api.get<CurrentFeeTariffsResponse>('/manager/fee-tariffs/current');
  }

  previewBillingPeriod(params: {
    year: number;
    month: number;
    q?: string;
    towerId?: string;
    pageNumber?: number;
    pageSize?: number;
  }): Observable<BillingPeriodPreviewResponse> {
    return this.api.get<BillingPeriodPreviewResponse>('/manager/billing-periods/preview', params);
  }

  issueBillingPeriod(request: BillingPeriodIssueRequest): Observable<BillingPeriodIssueResponse> {
    return this.api.post<BillingPeriodIssueResponse>('/manager/billing-periods', request);
  }

  getInvoices(params: {
    periodId?: string;
    year?: number;
    month?: number;
    towerId?: string;
    apartmentId?: string;
    status?: InvoiceDisplayStatus | '';
    q?: string;
    pageNumber?: number;
    pageSize?: number;
  }): Observable<PaginatedResponse<InvoiceListItem>> {
    return this.api.get<PaginatedResponse<InvoiceListItem>>('/manager/invoices', params);
  }

  getInvoiceSummary(params: {
    periodId?: string;
    year?: number;
    month?: number;
    towerId?: string;
  }): Observable<InvoiceSummaryResponse> {
    return this.api.get<InvoiceSummaryResponse>('/manager/invoices/summary', params);
  }

  getInvoiceDetail(id: string): Observable<InvoiceDetailResponse> {
    return this.api.get<InvoiceDetailResponse>(`/manager/invoices/${id}`);
  }

  payInvoice(id: string, request: InvoicePayRequest): Observable<InvoiceDetailResponse> {
    return this.api.post<InvoiceDetailResponse>(`/manager/invoices/${id}/pay`, request);
  }

  voidInvoice(id: string, request: InvoiceVoidRequest): Observable<InvoiceDetailResponse> {
    return this.api.post<InvoiceDetailResponse>(`/manager/invoices/${id}/void`, request);
  }

  openOrDownloadPdf(id: string, type: 'invoice' | 'receipt', fallbackName: string): Observable<void> {
    return new Observable<void>((observer) => {
      this.api.getBlob(`/manager/invoices/${id}/print`, { type }).subscribe({
        next: (res) => {
          const blob = res.body;
          if (blob) {
            const url = URL.createObjectURL(blob);
            const win = window.open(url, '_blank');
            if (!win) {
              const a = document.createElement('a');
              a.href = url;
              a.download = fallbackName;
              a.click();
            }
            setTimeout(() => URL.revokeObjectURL(url), 60_000);
          }
          observer.next();
          observer.complete();
        },
        error: (err) => observer.error(err),
      });
    });
  }

  exportInvoices(params: {
    periodId?: string;
    year?: number;
    month?: number;
    towerId?: string;
    apartmentId?: string;
    status?: string;
    q?: string;
    format?: 'xlsx' | 'csv';
  }): Observable<void> {
    return new Observable<void>((observer) => {
      const format = params.format ?? 'xlsx';
      this.api.getBlob('/manager/invoices/export', { ...params, format }).subscribe({
        next: (res) => {
          const blob = res.body;
          if (blob) {
            const disposition = res.headers.get('Content-Disposition') || '';
            const match = disposition.match(/filename="?([^"]+)"?/i);
            const filename = match?.[1] || `danh-sach-hoa-don.${format}`;
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 30_000);
          }
          observer.next();
          observer.complete();
        },
        error: (err) => observer.error(err),
      });
    });
  }
}
