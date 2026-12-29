// Copyright © Erickson Lopez. MIT License.
import { TestBed } from '@angular/core/testing';
import { Router, ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../auth/auth.service';
import { authGuard, adminGuard, guestGuard } from './guards';

describe('Guards', () => {
  let authServiceSpy: {
    isAuthenticated: ReturnType<typeof vi.fn>;
    isAdmin: ReturnType<typeof vi.fn>;
  };
  let routerSpy: { createUrlTree: ReturnType<typeof vi.fn> };
  let mockRoute: ActivatedRouteSnapshot;
  let mockState: RouterStateSnapshot;

  beforeEach(() => {
    authServiceSpy = {
      isAuthenticated: vi.fn().mockReturnValue(false),
      isAdmin: vi.fn().mockReturnValue(false)
    };
    routerSpy = {
      createUrlTree: vi.fn().mockReturnValue({} as UrlTree)
    };

    mockRoute = {} as ActivatedRouteSnapshot;
    mockState = { url: '/products' } as RouterStateSnapshot;

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    });
  });

  describe('authGuard', () => {
    it('should allow access when user is authenticated', () => {
      authServiceSpy.isAuthenticated.mockReturnValue(true);

      const result = TestBed.runInInjectionContext(() => authGuard(mockRoute, mockState));

      expect(result).toBe(true);
    });

    it('should redirect to /auth/login when user is not authenticated', () => {
      authServiceSpy.isAuthenticated.mockReturnValue(false);

      TestBed.runInInjectionContext(() => authGuard(mockRoute, mockState));

      expect(routerSpy.createUrlTree).toHaveBeenCalledWith(
        ['/auth/login'],
        { queryParams: { returnUrl: '/products' } }
      );
    });
  });

  describe('adminGuard', () => {
    it('should allow access when user is admin', () => {
      authServiceSpy.isAdmin.mockReturnValue(true);

      const result = TestBed.runInInjectionContext(() => adminGuard(mockRoute, mockState));

      expect(result).toBe(true);
    });

    it('should redirect to /dashboard when user is not admin', () => {
      authServiceSpy.isAdmin.mockReturnValue(false);

      TestBed.runInInjectionContext(() => adminGuard(mockRoute, mockState));

      expect(routerSpy.createUrlTree).toHaveBeenCalledWith(['/dashboard']);
    });
  });

  describe('guestGuard', () => {
    it('should allow access when user is NOT authenticated', () => {
      authServiceSpy.isAuthenticated.mockReturnValue(false);

      const result = TestBed.runInInjectionContext(() => guestGuard(mockRoute, mockState));

      expect(result).toBe(true);
    });

    it('should redirect to /dashboard when user IS authenticated', () => {
      authServiceSpy.isAuthenticated.mockReturnValue(true);

      TestBed.runInInjectionContext(() => guestGuard(mockRoute, mockState));

      expect(routerSpy.createUrlTree).toHaveBeenCalledWith(['/dashboard']);
    });
  });
});
