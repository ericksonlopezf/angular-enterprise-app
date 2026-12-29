// Copyright © Erickson Lopez. MIT License.
import { inject } from '@angular/core';
import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpErrorResponse } from '@angular/common/http';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { extractApiErrorMessage } from '../models/error-utils';

export { extractApiErrorMessage };

/**
 * JWT Interceptor:
 * 1. Attaches Bearer token to every outgoing request (except auth endpoints).
 * 2. On 401: attempts token refresh once, then retries original request.
 * 3. If refresh fails: logs out and redirects to login.
 */
export const jwtInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn) => {
  const auth = inject(AuthService);

  const token = auth.getAccessToken();
  const isAuthEndpoint =
    req.url.includes('/auth/login') ||
    req.url.includes('/auth/register') ||
    req.url.includes('/auth/refresh');

  if (!token || isAuthEndpoint) {
    return next(req);
  }

  const authReq = req.clone({
    setHeaders: { Authorization: `Bearer ${token}` }
  });

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401) {
        return throwError(() => error);
      }

      const currentToken = auth.getAccessToken();
      if (currentToken && currentToken !== token) {
        // Token was already refreshed by a concurrent request — retry with new token
        const retryReq = req.clone({
          setHeaders: { Authorization: `Bearer ${currentToken}` }
        });
        return next(retryReq);
      }

      // Attempt refresh
      auth.setRefreshing(true);
      return auth.refreshToken().pipe(
        switchMap(response => {
          auth.setRefreshing(false);
          const retryReq = req.clone({
            setHeaders: { Authorization: `Bearer ${response.accessToken}` }
          });
          return next(retryReq);
        }),
        catchError(refreshError => {
          auth.setRefreshing(false);
          auth.logout();
          return throwError(() => refreshError);
        })
      );
    })
  );
};

/**
 * Error Interceptor:
 * Transforms HTTP errors into user-readable messages.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const message = extractApiErrorMessage(error);
      return throwError(() => ({ ...error, userMessage: message }));
    })
  );
};
