// ============================================================
// src/app/core/interceptors/loading.interceptor.ts
//
// WHY a loading interceptor?
//   Tracks ALL active HTTP requests in ONE place.
//   When any request starts → show spinner.
//   When ALL requests complete → hide spinner.
//   Components never need to manage loading state manually.
// ============================================================

import { Injectable } from '@angular/core';
import {
  HttpInterceptor,
  HttpRequest,
  HttpHandler,
  HttpEvent
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { LoadingService } from '../services/loading.service';

@Injectable()
export class LoadingInterceptor implements HttpInterceptor {
  private activeRequests = 0;

  constructor(private loadingService: LoadingService) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    // Show spinner when first request fires
    if (this.activeRequests === 0) {
      this.loadingService.show();
    }
    this.activeRequests++;

    return next.handle(req).pipe(
      // finalize() runs on success AND error — always hides spinner
      finalize(() => {
        this.activeRequests--;
        if (this.activeRequests === 0) {
          this.loadingService.hide();
        }
      })
    );
  }
}
