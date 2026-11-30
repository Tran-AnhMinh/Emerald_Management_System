import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, switchMap, tap } from 'rxjs';
import {
  AuthTokensResponse,
  BaseResponse,
  ChangePasswordRequest,
  LoginRequest,
  MeResponse,
} from '../models/api.models';

const ACCESS_TOKEN_KEY = 'emerald_access_token';
const REFRESH_TOKEN_KEY = 'emerald_refresh_token';
const USER_CACHE_KEY = 'emerald_me_cache';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly currentUser = signal<MeResponse | null>(this.readCachedUser());
  readonly isAuthenticated = computed(() => !!this.getAccessToken());
  readonly isManager = computed(() => this.currentUser()?.role === 'MANAGER');
  readonly isResident = computed(() => this.currentUser()?.role === 'RESIDENT');

  getAccessToken(): string | null {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  private saveTokens(tokens: AuthTokensResponse): void {
    if (tokens.access_token) {
      localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access_token);
    }
    if (tokens.refresh_token) {
      localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token);
    }
  }

  private saveUser(me: MeResponse | null): void {
    this.currentUser.set(me);
    if (me) {
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(me));
    } else {
      localStorage.removeItem(USER_CACHE_KEY);
    }
  }

  private readCachedUser(): MeResponse | null {
    try {
      const raw = localStorage.getItem(USER_CACHE_KEY);
      return raw ? (JSON.parse(raw) as MeResponse) : null;
    } catch {
      return null;
    }
  }

  clearSession(): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    this.saveUser(null);
  }

  login(request: LoginRequest): Observable<MeResponse> {
    return this.http.post<AuthTokensResponse>('/api/v1/auth/login', request).pipe(
      tap((tokens) => this.saveTokens(tokens)),
      switchMap(() => this.fetchMe())
    );
  }

  refreshToken(): Observable<AuthTokensResponse> {
    const refreshToken = this.getRefreshToken();
    return this.http
      .post<AuthTokensResponse>('/api/v1/auth/refresh', { refreshToken })
      .pipe(tap((tokens) => this.saveTokens(tokens)));
  }

  fetchMe(): Observable<MeResponse> {
    return this.http.get<MeResponse | BaseResponse<MeResponse>>('/api/v1/me').pipe(
      map((res) => (res && typeof res === 'object' && 'meta' in res ? res.data : (res as MeResponse))),
      tap((me) => this.saveUser(me))
    );
  }

  ensureUserLoaded(): Observable<MeResponse | null> {
    if (!this.getAccessToken()) {
      this.saveUser(null);
      return of(null);
    }
    const existing = this.currentUser();
    if (existing) {
      return of(existing);
    }
    return this.fetchMe().pipe(
      catchError(() => {
        this.clearSession();
        return of(null);
      })
    );
  }

  changePassword(request: ChangePasswordRequest): Observable<MeResponse> {
    return this.http
      .post<void>('/api/v1/me/change-password', request)
      .pipe(switchMap(() => this.fetchMe()));
  }

  logout(): void {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      this.clearSession();
      this.router.navigate(['/login']);
      return;
    }
    this.http
      .post('/api/v1/auth/logout', { refreshToken }, { responseType: 'text' })
      .pipe(
        catchError(() => of('ok')),
        finalize(() => {
          this.clearSession();
          this.router.navigate(['/login']);
        })
      )
      .subscribe();
  }

  resolveHomeUrl(user: MeResponse | null = this.currentUser()): string {
    if (!user) return '/login';
    if (user.mustChangePassword) return '/first-password-change';
    return user.role === 'MANAGER' ? '/manager/dashboard' : '/resident/home';
  }
}
