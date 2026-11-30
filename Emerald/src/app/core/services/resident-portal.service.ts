import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  HouseholdMemberCreateRequest,
  HouseholdMemberCreateResponse,
  IncidentStatus,
  PaginatedResponse,
  ResidentHomeResponse,
  ResidentIncidentDetailResponse,
  ResidentIncidentListItem,
  ResidentInvoiceDetailResponse,
  ResidentInvoiceListResponse,
  ResidentProfileResponse,
} from '../models/api.models';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class ResidentPortalService {
  private readonly api = inject(ApiClientService);

  getHome(): Observable<ResidentHomeResponse> {
    return this.api.get<ResidentHomeResponse>('/resident/home');
  }

  getProfile(): Observable<ResidentProfileResponse> {
    return this.api.get<ResidentProfileResponse>('/resident/profile');
  }

  addHouseholdMember(
    request: HouseholdMemberCreateRequest
  ): Observable<HouseholdMemberCreateResponse> {
    return this.api.post<HouseholdMemberCreateResponse>('/resident/household-members', request);
  }

  getInvoices(params: {
    pageNumber?: number;
    pageSize?: number;
  }): Observable<ResidentInvoiceListResponse> {
    return this.api.get<ResidentInvoiceListResponse>('/resident/invoices', params);
  }

  getInvoiceDetail(id: string): Observable<ResidentInvoiceDetailResponse> {
    return this.api.get<ResidentInvoiceDetailResponse>(`/resident/invoices/${id}`);
  }

  getIncidents(params: {
    status?: IncidentStatus | '';
    pageNumber?: number;
    pageSize?: number;
  }): Observable<PaginatedResponse<ResidentIncidentListItem>> {
    return this.api.get<PaginatedResponse<ResidentIncidentListItem>>('/resident/incidents', params);
  }

  getIncidentDetail(id: string): Observable<ResidentIncidentDetailResponse> {
    return this.api.get<ResidentIncidentDetailResponse>(`/resident/incidents/${id}`);
  }

  createIncident(payload: {
    title: string;
    area: string;
    description: string;
    files?: File[];
  }): Observable<ResidentIncidentDetailResponse> {
    const fd = new FormData();
    fd.append('title', payload.title);
    fd.append('area', payload.area);
    fd.append('description', payload.description);
    for (const file of payload.files ?? []) {
      fd.append('files', file, file.name);
    }
    return this.api.postMultipart<ResidentIncidentDetailResponse>('/resident/incidents', fd);
  }

  cancelIncident(id: string): Observable<ResidentIncidentDetailResponse> {
    return this.api.post<ResidentIncidentDetailResponse>(`/resident/incidents/${id}/cancel`, {});
  }
}
