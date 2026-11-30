import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  IncidentCancelReason,
  IncidentChannel,
  IncidentDetailResponse,
  IncidentListItem,
  IncidentStatus,
  IncidentSummaryResponse,
  PaginatedResponse,
} from '../models/api.models';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class IncidentService {
  private readonly api = inject(ApiClientService);

  getIncidents(params: {
    q?: string;
    towerId?: string;
    status?: IncidentStatus | '';
    apartmentId?: string;
    pageNumber?: number;
    pageSize?: number;
  }): Observable<PaginatedResponse<IncidentListItem>> {
    return this.api.get<PaginatedResponse<IncidentListItem>>('/manager/incidents', params);
  }

  getIncidentSummary(towerId?: string): Observable<IncidentSummaryResponse> {
    return this.api.get<IncidentSummaryResponse>('/manager/incidents/summary', { towerId });
  }

  getIncidentDetail(id: string): Observable<IncidentDetailResponse> {
    return this.api.get<IncidentDetailResponse>(`/manager/incidents/${id}`);
  }

  createManagerIncident(payload: {
    apartmentId: string;
    reportedBy?: string | null;
    reporterName?: string | null;
    channel: Exclude<IncidentChannel, 'PORTAL'>;
    area: string;
    title: string;
    description?: string | null;
    files?: File[];
  }): Observable<IncidentDetailResponse> {
    const fd = new FormData();
    fd.append('apartmentId', payload.apartmentId);
    if (payload.reportedBy) {
      fd.append('reportedBy', payload.reportedBy);
    }
    if (payload.reporterName) {
      fd.append('reporterName', payload.reporterName);
    }
    fd.append('channel', payload.channel);
    fd.append('area', payload.area);
    fd.append('title', payload.title);
    if (payload.description) {
      fd.append('description', payload.description);
    }
    for (const file of payload.files ?? []) {
      fd.append('files', file, file.name);
    }
    return this.api.postMultipart<IncidentDetailResponse>('/manager/incidents', fd);
  }

  acknowledge(id: string): Observable<IncidentDetailResponse> {
    return this.api.post<IncidentDetailResponse>(`/manager/incidents/${id}/acknowledge`, {});
  }

  start(id: string, assigneeName: string): Observable<IncidentDetailResponse> {
    return this.api.post<IncidentDetailResponse>(`/manager/incidents/${id}/start`, {
      assigneeName,
    });
  }

  changeAssignee(id: string, assigneeName: string): Observable<IncidentDetailResponse> {
    return this.api.patch<IncidentDetailResponse>(`/manager/incidents/${id}/assignee`, {
      assigneeName,
    });
  }

  complete(id: string, note?: string | null): Observable<IncidentDetailResponse> {
    return this.api.post<IncidentDetailResponse>(`/manager/incidents/${id}/complete`, {
      note: note || null,
    });
  }

  revert(id: string): Observable<IncidentDetailResponse> {
    return this.api.post<IncidentDetailResponse>(`/manager/incidents/${id}/revert`, {});
  }

  cancel(
    id: string,
    cancelReason: IncidentCancelReason,
    note?: string | null
  ): Observable<IncidentDetailResponse> {
    return this.api.post<IncidentDetailResponse>(`/manager/incidents/${id}/cancel`, {
      cancelReason,
      note: note || null,
    });
  }
}
