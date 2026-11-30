import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { BaseResponse } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class ApiClientService {
  private readonly http = inject(HttpClient);
  readonly baseUrl = '/api/v1';

  private buildParams(query?: Record<string, unknown>): HttpParams {
    let params = new HttpParams();
    if (!query) return params;
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return params;
  }

  private unwrap<T>(res: T | BaseResponse<T>): T {
    if (res && typeof res === 'object' && 'meta' in res) {
      return (res as BaseResponse<T>).data;
    }
    return res as T;
  }

  get<T>(path: string, query?: Record<string, unknown>): Observable<T> {
    return this.http
      .get<T | BaseResponse<T>>(`${this.baseUrl}${path}`, {
        params: this.buildParams(query),
      })
      .pipe(map((res) => this.unwrap<T>(res)));
  }

  post<T>(path: string, body?: unknown): Observable<T> {
    return this.http
      .post<T | BaseResponse<T>>(`${this.baseUrl}${path}`, body ?? {})
      .pipe(map((res) => this.unwrap<T>(res)));
  }

  postVoid(path: string, body?: unknown): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}${path}`, body ?? {});
  }

  postMultipart<T>(path: string, formData: FormData): Observable<T> {
    return this.http
      .post<T | BaseResponse<T>>(`${this.baseUrl}${path}`, formData)
      .pipe(map((res) => this.unwrap<T>(res)));
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .put<T | BaseResponse<T>>(`${this.baseUrl}${path}`, body)
      .pipe(map((res) => this.unwrap<T>(res)));
  }

  patch<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .patch<T | BaseResponse<T>>(`${this.baseUrl}${path}`, body)
      .pipe(map((res) => this.unwrap<T>(res)));
  }

  getBlob(path: string, query?: Record<string, unknown>): Observable<HttpResponse<Blob>> {
    return this.http.get(`${this.baseUrl}${path}`, {
      params: this.buildParams(query),
      observe: 'response',
      responseType: 'blob',
    });
  }
}
