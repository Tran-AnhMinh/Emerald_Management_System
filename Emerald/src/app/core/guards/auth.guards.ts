import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const guestGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  if (!authService.getAccessToken()) {
    return true;
  }
  return authService.ensureUserLoaded().pipe(
    map((me) => (me ? router.createUrlTree([authService.resolveHomeUrl(me)]) : true))
  );
};

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  if (!authService.getAccessToken()) {
    return router.createUrlTree(['/login']);
  }
  return authService.ensureUserLoaded().pipe(
    map((me) => (me ? true : router.createUrlTree(['/login'])))
  );
};

export const managerGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  if (!authService.getAccessToken()) {
    return router.createUrlTree(['/login']);
  }
  return authService.ensureUserLoaded().pipe(
    map((me) => {
      if (!me) return router.createUrlTree(['/login']);
      if (me.mustChangePassword) return router.createUrlTree(['/first-password-change']);
      if (me.role !== 'MANAGER') return router.createUrlTree(['/resident/home']);
      return true;
    })
  );
};

export const residentGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  if (!authService.getAccessToken()) {
    return router.createUrlTree(['/login']);
  }
  return authService.ensureUserLoaded().pipe(
    map((me) => {
      if (!me) return router.createUrlTree(['/login']);
      if (me.mustChangePassword) return router.createUrlTree(['/first-password-change']);
      if (me.role !== 'RESIDENT') return router.createUrlTree(['/manager/dashboard']);
      return true;
    })
  );
};
