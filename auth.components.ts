// ============================================================
// src/app/features/auth/login/login.component.ts
//
// WHY Reactive Forms over Template-driven?
//   1. Form logic lives in TypeScript — fully testable without DOM
//   2. Built-in validators composable with custom validators
//   3. valueChanges / statusChanges are Observables — RxJS-friendly
//   4. Better for complex forms (conditional fields, cross-field validation)
//
// PATTERN: FormBuilder shorthand
//   fb.group({ field: [defaultValue, [validators]] })
//   is equivalent to:
//   new FormGroup({ field: new FormControl(defaultValue, [validators]) })
// ============================================================

import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  template: `
    <div class="auth-container">
      <div class="auth-card">
        <h1>Welcome back</h1>
        <p class="subtitle">Sign in to your NgShop account</p>

        <!-- Reactive Form — (ngSubmit) instead of (click) -->
        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">

          <div class="form-group">
            <label for="username">Username</label>
            <input
              id="username"
              type="text"
              formControlName="username"
              placeholder="e.g. johnd"
              [class.error]="isFieldInvalid('username')"
            />
            <!-- Show error only after field is touched (not on first load) -->
            <span class="error-msg" *ngIf="isFieldInvalid('username')">
              Username is required
            </span>
          </div>

          <div class="form-group">
            <label for="password">Password</label>
            <input
              id="password"
              type="password"
              formControlName="password"
              placeholder="••••••••"
              [class.error]="isFieldInvalid('password')"
            />
            <span class="error-msg" *ngIf="isFieldInvalid('password')">
              Password must be at least 6 characters
            </span>
          </div>

          <!-- API error message -->
          <div class="api-error" *ngIf="errorMsg">{{ errorMsg }}</div>

          <button
            type="submit"
            class="btn-primary"
            [disabled]="loginForm.invalid || isLoading"
          >
            {{ isLoading ? 'Signing in...' : 'Sign In' }}
          </button>
        </form>

        <p class="auth-link">
          Don't have an account?
          <a routerLink="/auth/register">Create one</a>
        </p>

        <!-- Demo hint — remove in production -->
        <div class="demo-hint">
          <small>Demo: username <strong>johnd</strong> / password <strong>m38rmF$</strong></small>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f8fafc;
      padding: 1rem;
    }
    .auth-card {
      background: white;
      border-radius: 16px;
      padding: 2.5rem;
      width: 100%;
      max-width: 420px;
      box-shadow: 0 4px 24px rgba(0,0,0,0.08);
    }
    h1 { font-size: 1.75rem; font-weight: 700; margin: 0 0 0.25rem; }
    .subtitle { color: #6b7280; margin: 0 0 2rem; }
    .form-group { margin-bottom: 1.25rem; }
    label { display: block; font-weight: 500; font-size: 0.875rem; margin-bottom: 0.375rem; }
    input {
      width: 100%; padding: 0.625rem 0.875rem;
      border: 1.5px solid #e5e7eb; border-radius: 8px;
      font-size: 1rem; transition: border-color 0.15s;
      box-sizing: border-box;
    }
    input:focus { outline: none; border-color: #6366f1; }
    input.error { border-color: #ef4444; }
    .error-msg { font-size: 0.75rem; color: #ef4444; margin-top: 0.25rem; display: block; }
    .api-error {
      background: #fef2f2; border: 1px solid #fca5a5;
      border-radius: 8px; padding: 0.75rem 1rem;
      color: #dc2626; font-size: 0.875rem; margin-bottom: 1rem;
    }
    .btn-primary {
      width: 100%; padding: 0.75rem;
      background: #6366f1; color: white;
      border: none; border-radius: 8px;
      font-size: 1rem; font-weight: 600;
      cursor: pointer; transition: background 0.15s;
    }
    .btn-primary:hover:not(:disabled) { background: #4f46e5; }
    .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
    .auth-link { text-align: center; margin-top: 1.5rem; color: #6b7280; }
    .auth-link a { color: #6366f1; font-weight: 500; text-decoration: none; }
    .demo-hint {
      text-align: center; margin-top: 1rem; padding: 0.75rem;
      background: #f0f9ff; border-radius: 8px; color: #0369a1;
    }
  `]
})
export class LoginComponent implements OnInit {

  loginForm!: FormGroup;
  isLoading = false;
  errorMsg = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.loginForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  isFieldInvalid(field: string): boolean {
    const control = this.loginForm.get(field);
    // touched: user has visited the field; invalid: validation failed
    return !!(control?.invalid && control?.touched);
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      // Mark all fields touched to show validation errors on submit attempt
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMsg = '';

    this.authService.login(this.loginForm.value).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/products';
        this.router.navigateByUrl(returnUrl);
      },
      error: (err: Error) => {
        this.errorMsg = err.message;
        this.isLoading = false;
      },
      complete: () => {
        this.isLoading = false;
      }
    });
  }
}


// ============================================================
// src/app/features/auth/register/register.component.ts
//
// Demonstrates: cross-field validation (password confirm match)
// ============================================================

import { AbstractControl, ValidationErrors } from '@angular/forms';

// Custom validator — a function that matches Angular's ValidatorFn signature
function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password');
  const confirm  = control.get('confirmPassword');
  if (password && confirm && password.value !== confirm.value) {
    return { passwordMismatch: true };  // returned object becomes the error
  }
  return null;  // null means valid
}

@Component({
  selector: 'app-register',
  template: `
    <div class="auth-container">
      <div class="auth-card">
        <h1>Create Account</h1>
        <p class="subtitle">Join NgShop today</p>

        <form [formGroup]="registerForm" (ngSubmit)="onSubmit()">

          <div class="form-row">
            <div class="form-group">
              <label>First Name</label>
              <input formControlName="firstname" type="text" />
            </div>
            <div class="form-group">
              <label>Last Name</label>
              <input formControlName="lastname" type="text" />
            </div>
          </div>

          <div class="form-group">
            <label>Email</label>
            <input formControlName="email" type="email" />
            <span class="error-msg" *ngIf="isFieldInvalid('email')">
              Valid email required
            </span>
          </div>

          <div class="form-group">
            <label>Username</label>
            <input formControlName="username" type="text" />
          </div>

          <div class="form-group">
            <label>Password</label>
            <input formControlName="password" type="password" />
          </div>

          <div class="form-group">
            <label>Confirm Password</label>
            <input formControlName="confirmPassword" type="password" />
            <!-- Cross-field error lives on the FORM GROUP, not a single control -->
            <span class="error-msg" *ngIf="registerForm.hasError('passwordMismatch') && registerForm.get('confirmPassword')?.touched">
              Passwords do not match
            </span>
          </div>

          <div class="api-error" *ngIf="errorMsg">{{ errorMsg }}</div>
          <div class="api-success" *ngIf="successMsg">{{ successMsg }}</div>

          <button type="submit" class="btn-primary" [disabled]="registerForm.invalid || isLoading">
            {{ isLoading ? 'Creating account...' : 'Create Account' }}
          </button>
        </form>

        <p class="auth-link">
          Already have an account? <a routerLink="/auth/login">Sign in</a>
        </p>
      </div>
    </div>
  `,
  styles: [`
    /* Reuse login styles + add */
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .api-success {
      background: #f0fdf4; border: 1px solid #86efac;
      border-radius: 8px; padding: 0.75rem 1rem;
      color: #16a34a; font-size: 0.875rem; margin-bottom: 1rem;
    }
    /* (paste login styles here in actual implementation) */
  `]
})
export class RegisterComponent implements OnInit {

  registerForm!: FormGroup;
  isLoading = false;
  errorMsg = '';
  successMsg = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.registerForm = this.fb.group(
      {
        firstname: ['', Validators.required],
        lastname:  ['', Validators.required],
        email:     ['', [Validators.required, Validators.email]],
        username:  ['', [Validators.required, Validators.minLength(3)]],
        password:  ['', [Validators.required, Validators.minLength(6)]],
        confirmPassword: ['', Validators.required]
      },
      { validators: passwordMatchValidator }  // group-level validator
    );
  }

  isFieldInvalid(field: string): boolean {
    const c = this.registerForm.get(field);
    return !!(c?.invalid && c?.touched);
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    const { confirmPassword, ...userData } = this.registerForm.value;

    this.authService.register(userData).subscribe({
      next: () => {
        this.successMsg = 'Account created! Redirecting to login...';
        setTimeout(() => this.router.navigate(['/auth/login']), 1500);
      },
      error: (err: Error) => {
        this.errorMsg = err.message;
        this.isLoading = false;
      },
      complete: () => {
        this.isLoading = false;
      }
    });
  }
}
