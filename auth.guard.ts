// ============================================================
// src/app/core/guards/auth.guard.ts
//
// WHY a Guard?
//   Angular evaluates guards BEFORE loading a route.
//   If the user isn't logged in, we redirect them to login.
//   Without this, unauthenticated users could navigate to /cart or /checkout
//   and see empty/broken pages, or leak API calls without a token.
//
// MODERN ANGULAR (v15+):
//   Use functional guards: export const authGuard = () => {...}
//   instead of a class. Both work; class shown here for DI demonstration.
// ============================================================

import { Injectable } from '@angular/core';
import {
  CanActivate,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  Router,
  UrlTree
} from '@angular/router';
import { Observable, map, take } from 'rxjs';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {

  constructor(private authService: AuthService, private router: Router) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> | boolean | UrlTree {

    // Sync check first — avoids an async round-trip for already-known state
    if (this.authService.isLoggedIn) {
      return true;
    }

    // Async check against the stream (in case state hasn't settled)
    return this.authService.currentUser$.pipe(
      take(1),
      map(user => {
        if (user) return true;

        // Redirect to login, passing the intended URL as a query param
        // so after login we can navigate back: /auth/login?returnUrl=/checkout
        return this.router.createUrlTree(['/auth/login'], {
          queryParams: { returnUrl: state.url }
        });
      })
    );
  }
}


// ============================================================
// src/app/core/guards/no-auth.guard.ts
// Prevents logged-in users from seeing login/register pages
// ============================================================

import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { Observable, map, take } from 'rxjs';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class NoAuthGuard implements CanActivate {

  constructor(private authService: AuthService, private router: Router) {}

  canActivate(): Observable<boolean | UrlTree> {
    return this.authService.currentUser$.pipe(
      take(1),
      map(user => user ? this.router.createUrlTree(['/products']) : true)
    );
  }
}
