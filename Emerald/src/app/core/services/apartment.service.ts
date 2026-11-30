import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ApartmentCreateRequest,
  ApartmentDetailResponse,
  ApartmentListItem,
  ApartmentResidenciesResponse,
  ApartmentStatus,
  ApartmentVehiclesResponse,
  PaginatedResponse,
  VehicleCreateRequest,
  VehicleItem,
  VehicleRevokeRequest,
} from '../models/api.models';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class ApartmentService {
  private readonly api = inject(ApiClientService);

  getApartments(params: {
    q?: string;
    towerId?: string;
    status?: ApartmentStatus | '';
    hasHead?: boolean;
    pageNumber?: number;
    pageSize?: number;
  }): Observable<PaginatedResponse<ApartmentListItem>> {
    return this.api.get<PaginatedResponse<ApartmentListItem>>('/manager/apartments', params);
  }

  createApartment(request: ApartmentCreateRequest): Observable<ApartmentDetailResponse> {
    return this.api.post<ApartmentDetailResponse>('/manager/apartments', request);
  }

  getApartmentDetail(id: string): Observable<ApartmentDetailResponse> {
    return this.api.get<ApartmentDetailResponse>(`/manager/apartments/${id}`);
  }

  getApartmentResidencies(id: string, current?: boolean): Observable<ApartmentResidenciesResponse> {
    return this.api.get<ApartmentResidenciesResponse>(`/manager/apartments/${id}/residencies`, {
      current,
    });
  }

  getApartmentVehicles(
    id: string,
    status: 'ACTIVE' | 'ALL' = 'ACTIVE'
  ): Observable<ApartmentVehiclesResponse> {
    return this.api.get<ApartmentVehiclesResponse>(`/manager/apartments/${id}/vehicles`, {
      status,
    });
  }

  createVehicle(apartmentId: string, request: VehicleCreateRequest): Observable<VehicleItem> {
    return this.api.post<VehicleItem>(`/manager/apartments/${apartmentId}/vehicles`, request);
  }

  revokeVehicle(vehicleId: string, request?: VehicleRevokeRequest): Observable<VehicleItem> {
    return this.api.post<VehicleItem>(`/manager/vehicles/${vehicleId}/revoke`, request ?? {});
  }
}
