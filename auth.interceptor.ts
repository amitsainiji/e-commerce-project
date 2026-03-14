// ============================================================
// src/app/core/interceptors/auth.interceptor.ts
//
// WHY an Interceptor?
//   Without it, every single service method would need:
//     headers: { Authorization: `Bearer ${token}` }
//   That's repeated code in 10+ places and easy to forget.
//
//   The interceptor runs on EVERY outgoing HTTP request automatically.
//   This is the "middleware" pattern — cross-cutting concerns in one place.
//
// FLOW: Component → Service → HttpClient → [INTERCEPTOR] → API Server
//                                             ↑ adds JWT here
// ============================================================

import { Injectable } from '@angular/core';
import {
  HttpInterceptor,
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  constructor(private authService: AuthService, private router: Router) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const token = this.authService.getToken();

    // Clone the request — HttpRequests are IMMUTABLE; we can't modify in place
    const authReq = token
      ? req.clone({
          setHeaders: { Authorization: `Bearer ${token}` }
        })
      : req;

    return next.handle(authReq).pipe(
      catchError((error: HttpErrorResponse) => {
        // 401 Unauthorized — token expired or invalid
        if (error.status === 401) {
          this.authService.logout();
          this.router.navigate(['/auth/login'], {
            queryParams: { returnUrl: this.router.url }
          });
        }

        // 403 Forbidden
        if (error.status === 403) {
          this.router.navigate(['/']);
        }

        return throwError(() => error);
      })
    );
  }
}
