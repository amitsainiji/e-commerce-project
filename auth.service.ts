// ============================================================
// src/app/core/services/auth.service.ts
//
// WHY BehaviorSubject?
//   - BehaviorSubject holds the CURRENT VALUE and emits it to NEW subscribers
//     immediately. Perfect for "is user logged in?" which many components need.
//   - We expose an Observable (currentUser$) not the Subject itself — this
//     prevents external code from calling .next() and corrupting state.
//
// WHY providedIn: 'root'?
//   - Creates a single instance (singleton) shared across the entire app.
//   - No need to add to any module's providers array.
// ============================================================

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { tap, catchError, map } from 'rxjs/operators';
import { User, LoginCredentials, AuthResponse } from '../models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly TOKEN_KEY = 'ng_shop_token';
  private readonly USER_KEY  = 'ng_shop_user';

  // BehaviorSubject — private so only this service can emit new values
  private currentUserSubject = new BehaviorSubject<User | null>(
    this.getUserFromStorage()  // initialise with persisted user on page reload
  );

  // Public Observable — components subscribe to this, never to the Subject directly
  currentUser$: Observable<User | null> = this.currentUserSubject.asObservable();

  // Derived boolean stream — useful for *ngIf="authService.isLoggedIn$ | async"
  isLoggedIn$: Observable<boolean> = this.currentUser$.pipe(
    map(user => !!user)
  );

  constructor(private http: HttpClient, private router: Router) {}

  // ─── Synchronous helpers (used in Guards) ───────────────────────────────────

  get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  get isLoggedIn(): boolean {
    return !!this.currentUser;
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  // ─── Auth Actions ────────────────────────────────────────────────────────────

  login(credentials: LoginCredentials): Observable<User> {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/login`, credentials)
      .pipe(
        tap((res: AuthResponse) => {
          // FakeStoreAPI returns { token: '...' }
          const user: User = {
            username: credentials.username,
            email: credentials.username, // FakeStore uses username as identifier
            token: res.token
          };
          this.persistSession(res.token, user);
          this.currentUserSubject.next(user);  // 🔥 emit new value to all subscribers
        }),
        map((res: AuthResponse) => ({
          username: credentials.username,
          email: credentials.username,
          token: res.token
        })),
        catchError(err => {
          console.error('Login failed:', err);
          return throwError(() => new Error('Invalid username or password.'));
        })
      );
  }

  register(user: Partial<User>): Observable<User> {
    return this.http
      .post<User>(`${environment.apiUrl}/users`, user)
      .pipe(
        catchError(err => {
          console.error('Registration failed:', err);
          return throwError(() => new Error('Registration failed. Try again.'));
        })
      );
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUserSubject.next(null);   // 🔥 null signals "logged out" to all subscribers
    this.router.navigate(['/auth/login']);
  }

  // ─── Private helpers ─────────────────────────────────────────────────────────

  private persistSession(token: string, user: User): void {
    localStorage.setItem(this.TOKEN_KEY, token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
  }

  private getUserFromStorage(): User | null {
    try {
      const raw = localStorage.getItem(this.USER_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }
}
