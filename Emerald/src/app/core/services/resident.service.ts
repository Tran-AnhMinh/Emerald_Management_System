import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  PaginatedResponse,
  ResidencyMoveOutRequest,
  ResidencyMoveOutResponse,
  ResidentDetailResponse,
  ResidentHeadCreateRequest,
  ResidentHeadCreateResponse,
  ResidentListItem,
  ResidentPasswordResetResponse,
  ResidentUpdateRequest,
} from '../models/api.models';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class ResidentService {
  private readonly api = inject(ApiClientService);

  getResidents(params: {
    q?: string;
    towerId?: string;
    residing?: boolean;
    pageNumber?: number;
    pageSize?: number;
  }): Observable<PaginatedResponse<ResidentListItem>> {
    return this.api.get<PaginatedResponse<ResidentListItem>>('/manager/residents', params);
  }

  getResidentDetail(id: string): Observable<ResidentDetailResponse> {
    return this.api.get<ResidentDetailResponse>(`/manager/residents/${id}`);
  }

  createResidentHead(request: ResidentHeadCreateRequest): Observable<ResidentHeadCreateResponse> {
    return this.api.post<ResidentHeadCreateResponse>('/manager/residents/heads', request);
  }

  updateResident(id: string, request: ResidentUpdateRequest): Observable<ResidentDetailResponse> {
    return this.api.put<ResidentDetailResponse>(`/manager/residents/${id}`, request);
  }

  resetPassword(
    id: string,
    temporaryPassword?: string | null
  ): Observable<ResidentPasswordResetResponse> {
    const body = temporaryPassword ? { temporaryPassword } : {};
    return this.api.post<ResidentPasswordResetResponse>(
      `/manager/residents/${id}/account/reset-password`,
      body
    );
  }

  lockAccount(id: string): Observable<{ userId: string; status: string }> {
    return this.api.post<{ userId: string; status: string }>(
      `/manager/residents/${id}/account/lock`,
      {}
    );
  }

  moveOut(
    residencyId: string,
    request: ResidencyMoveOutRequest
  ): Observable<ResidencyMoveOutResponse> {
    return this.api.post<ResidencyMoveOutResponse>(
      `/manager/residencies/${residencyId}/move-out`,
      request
    );
  }
}
