import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { DashboardResponse } from '../models/api.models';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly api = inject(ApiClientService);

  getDashboard(): Observable<DashboardResponse> {
    return this.api.get<DashboardResponse>('/manager/dashboard');
  }
}
