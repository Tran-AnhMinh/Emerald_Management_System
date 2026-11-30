import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';
import { TowerItem, TowerListResponse } from '../models/api.models';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class TowerService {
  private readonly api = inject(ApiClientService);
  private towersCache$?: Observable<TowerItem[]>;

  getTowers(forceRefresh = false): Observable<TowerItem[]> {
    if (!this.towersCache$ || forceRefresh) {
      this.towersCache$ = this.api
        .get<TowerListResponse>('/towers')
        .pipe(
          map((res) => res?.items ?? []),
          shareReplay(1)
        );
    }
    return this.towersCache$;
  }
}
