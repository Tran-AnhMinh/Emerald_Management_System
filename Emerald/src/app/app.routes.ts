import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { map } from 'rxjs';
import {
  authGuard,
  guestGuard,
  managerGuard,
  residentGuard,
} from './core/guards/auth.guards';
import { AuthService } from './core/services/auth.service';
import { ManagerLayoutComponent } from './shared/layouts/manager-layout.component';
import { ResidentLayoutComponent } from './shared/layouts/resident-layout.component';

const rootRedirectGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  if (!authService.getAccessToken()) {
    return router.createUrlTree(['/login']);
  }
  return authService.ensureUserLoaded().pipe(
    map((me) => router.createUrlTree([authService.resolveHomeUrl(me)]))
  );
};

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [rootRedirectGuard],
    children: [],
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Đăng nhập · Emerald',
    loadComponent: () =>
      import('./features/auth/login.page').then((m) => m.LoginPageComponent),
  },
  {
    path: 'first-password-change',
    canActivate: [authGuard],
    title: 'Đặt mật khẩu mới · Emerald',
    loadComponent: () =>
      import('./features/auth/first-password-change.page').then(
        (m) => m.FirstPasswordChangePageComponent
      ),
  },
  {
    path: 'change-password',
    canActivate: [authGuard],
    title: 'Đổi mật khẩu · Emerald',
    loadComponent: () =>
      import('./features/auth/first-password-change.page').then(
        (m) => m.FirstPasswordChangePageComponent
      ),
  },
  {
    path: 'manager',
    component: ManagerLayoutComponent,
    canActivate: [managerGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Tổng quan · Emerald BQL',
        loadComponent: () =>
          import('./features/manager/dashboard/manager-dashboard.page').then(
            (m) => m.ManagerDashboardPageComponent
          ),
      },
      {
        path: 'apartments',
        title: 'Căn hộ · Emerald BQL',
        loadComponent: () =>
          import('./features/manager/apartments/apartment-list.page').then(
            (m) => m.ApartmentListPageComponent
          ),
      },
      {
        path: 'apartments/:id',
        pathMatch: 'full',
        redirectTo: 'apartments/:id/overview',
      },
      {
        path: 'apartments/:id/:tab',
        title: 'Chi tiết căn hộ · Emerald BQL',
        loadComponent: () =>
          import('./features/manager/apartments/apartment-detail.page').then(
            (m) => m.ApartmentDetailPageComponent
          ),
      },
      {
        path: 'residents',
        title: 'Cư dân · Emerald BQL',
        loadComponent: () =>
          import('./features/manager/residents/resident-list.page').then(
            (m) => m.ResidentListPageComponent
          ),
      },
      {
        path: 'residents/:id',
        title: 'Hồ sơ cư dân · Emerald BQL',
        loadComponent: () =>
          import('./features/manager/residents/resident-detail.page').then(
            (m) => m.ResidentDetailPageComponent
          ),
      },
      {
        path: 'invoices',
        title: 'Hóa đơn · Emerald BQL',
        loadComponent: () =>
          import('./features/manager/invoices/invoice-list.page').then(
            (m) => m.InvoiceListPageComponent
          ),
      },
      {
        path: 'invoices/generate',
        title: 'Tạo hóa đơn tháng · Emerald BQL',
        loadComponent: () =>
          import('./features/manager/invoices/invoice-generate.page').then(
            (m) => m.InvoiceGeneratePageComponent
          ),
      },
      {
        path: 'invoices/:id',
        title: 'Chi tiết hóa đơn · Emerald BQL',
        loadComponent: () =>
          import('./features/manager/invoices/invoice-detail.page').then(
            (m) => m.InvoiceDetailPageComponent
          ),
      },
      {
        path: 'incidents',
        title: 'Sự cố · Emerald BQL',
        loadComponent: () =>
          import('./features/manager/incidents/incident-list.page').then(
            (m) => m.IncidentListPageComponent
          ),
      },
      {
        path: 'incidents/:id',
        title: 'Chi tiết sự cố · Emerald BQL',
        loadComponent: () =>
          import('./features/manager/incidents/incident-detail.page').then(
            (m) => m.IncidentDetailPageComponent
          ),
      },
    ],
  },
  {
    path: 'resident',
    component: ResidentLayoutComponent,
    canActivate: [residentGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      {
        path: 'home',
        title: 'Cổng cư dân · Emerald',
        loadComponent: () =>
          import('./features/resident/home/resident-home.page').then(
            (m) => m.ResidentHomePageComponent
          ),
      },
      {
        path: 'invoices',
        title: 'Hóa đơn của tôi · Emerald',
        loadComponent: () =>
          import('./features/resident/invoices/resident-invoice-list.page').then(
            (m) => m.ResidentInvoiceListPageComponent
          ),
      },
      {
        path: 'invoices/:id',
        title: 'Chi tiết hóa đơn · Emerald',
        loadComponent: () =>
          import('./features/resident/invoices/resident-invoice-detail.page').then(
            (m) => m.ResidentInvoiceDetailPageComponent
          ),
      },
      {
        path: 'incidents',
        title: 'Yêu cầu sự cố · Emerald',
        loadComponent: () =>
          import('./features/resident/incidents/resident-incident-list.page').then(
            (m) => m.ResidentIncidentListPageComponent
          ),
      },
      {
        path: 'incidents/:id',
        title: 'Chi tiết yêu cầu · Emerald',
        loadComponent: () =>
          import('./features/resident/incidents/resident-incident-detail.page').then(
            (m) => m.ResidentIncidentDetailPageComponent
          ),
      },
      {
        path: 'profile',
        title: 'Hồ sơ của tôi · Emerald',
        loadComponent: () =>
          import('./features/resident/profile/resident-profile.page').then(
            (m) => m.ResidentProfilePageComponent
          ),
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
