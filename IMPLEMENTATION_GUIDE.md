# 📘 NgShop — Complete Implementation Guide

## STEP 1: Create the Angular Project

```bash
# Install Angular CLI globally
npm install -g @angular/cli

# Create new project
ng new ng-shop --routing --style=css --strict

cd ng-shop
```

---

## STEP 2: Install Dependencies

```bash
# Optional: JSON Server for local mock API
npm install --save-dev json-server
```

No third-party UI library needed — we use pure CSS for full learning value.

---

## STEP 3: Set Up Environment Files

**src/environments/environment.ts**
```typescript
export const environment = {
  production: false,
  apiUrl: 'https://fakestoreapi.com'
  // To use JSON Server locally: apiUrl: 'http://localhost:3000'
};
```

**src/environments/environment.prod.ts**
```typescript
export const environment = {
  production: true,
  apiUrl: 'https://fakestoreapi.com'
};
```

---

## STEP 4: Generate Files with Angular CLI

Always use the CLI — it generates the boilerplate AND auto-registers components in modules.

```bash
# Core module (singleton services)
ng generate module core

# Shared module (reusable components)
ng generate module shared

# Feature modules (lazy loaded)
ng generate module features/auth --routing
ng generate module features/products --routing
ng generate module features/cart
ng generate module features/checkout
ng generate module features/orders

# Services
ng generate service core/services/auth
ng generate service core/services/product
ng generate service core/services/cart
ng generate service core/services/loading
ng generate service core/services/order

# Guards
ng generate guard core/guards/auth
ng generate guard core/guards/no-auth

# Interceptors
ng generate interceptor core/interceptors/auth
ng generate interceptor core/interceptors/loading

# Shared components
ng generate component shared/components/header
ng generate component shared/components/footer
ng generate component shared/components/spinner
ng generate component shared/components/product-card
ng generate component shared/components/star-rating

# Pipes
ng generate pipe shared/pipes/truncate
ng generate pipe shared/pipes/currency-format
ng generate pipe shared/pipes/star-rating

# Directives
ng generate directive shared/directives/highlight
ng generate directive shared/directives/lazy-img
ng generate directive shared/directives/click-outside

# Feature components
ng generate component features/auth/login
ng generate component features/auth/register
ng generate component features/products/product-list
ng generate component features/products/product-detail
ng generate component features/cart/cart
ng generate component features/checkout/checkout
ng generate component features/orders/order-summary
```

---

## STEP 5: Copy All Code from This Project

Copy each file's contents from the provided source files into the corresponding generated files.

---

## STEP 6: Wire Up AppModule

Replace `src/app/app.module.ts` with the provided version:
- Imports `BrowserModule`, `HttpClientModule`, `CoreModule`, `SharedModule`, `AppRoutingModule`
- Provides `HTTP_INTERCEPTORS` for `AuthInterceptor` and `LoadingInterceptor`

---

## STEP 7: Configure Routing

The routing is split into:
- `app-routing.module.ts` — root routes with lazy loading
- `auth-routing.module.ts` — `/auth/login`, `/auth/register`
- `products-routing.module.ts` — `/products`, `/products/:id`

Each child module uses `RouterModule.forChild()`.

---

## STEP 8: Declare Everything in SharedModule

In `shared.module.ts`, declare AND export all shared components, pipes, and directives.
Feature modules that need them just import `SharedModule`.

---

## STEP 9: Run the App

```bash
# Using FakeStore API (works immediately, no setup)
ng serve --open

# OR: Using JSON Server (local)
json-server --watch db.json --port 3000
# In a second terminal:
ng serve --open
```

Open: http://localhost:4200

---

## STEP 10: Test Each Feature

| Feature | URL | Test Action |
|---|---|---|
| Product listing | `/products` | Browse, search, filter, sort |
| Product detail | `/products/1` | View details, adjust qty, add to cart |
| Login | `/auth/login` | Use johnd / m38rmF$ |
| Register | `/auth/register` | Create new account |
| Cart | `/cart` | Adjust quantities, remove items |
| Checkout | `/checkout` | Fill form (3 steps), place order |
| Order summary | `/orders/summary` | View confirmed order |

---

## 🔑 Key Concepts Summary

### BehaviorSubject State Pattern
```typescript
// Service (single source of truth)
private cartSubject = new BehaviorSubject<Cart>(initialCart);
cart$ = this.cartSubject.asObservable(); // expose as Observable

// Update from service
this.cartSubject.next(newCart);

// Subscribe in component (or template)
this.cartService.cart$.subscribe(cart => { ... });
// OR in template: *ngFor="let item of cartService.cart$ | async"
```

### Interceptor Registration
```typescript
// app.module.ts — must use multi: true to stack interceptors
providers: [
  { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor,  multi: true },
  { provide: HTTP_INTERCEPTORS, useClass: LoadingInterceptor, multi: true }
]
```

### Lazy Loading Route
```typescript
{
  path: 'products',
  loadChildren: () => import('./features/products/products.module')
                        .then(m => m.ProductsModule)
}
```

### Reactive Form with Validation
```typescript
this.form = this.fb.group({
  email: ['', [Validators.required, Validators.email]],
  password: ['', [Validators.required, Validators.minLength(6)]]
});

// In template
<input formControlName="email" />
<span *ngIf="form.get('email')?.invalid && form.get('email')?.touched">
  Valid email required
</span>
```

### takeUntil for Memory Leak Prevention
```typescript
private destroy$ = new Subject<void>();

ngOnInit() {
  someObservable$.pipe(takeUntil(this.destroy$)).subscribe(...)
}

ngOnDestroy() {
  this.destroy$.next();    // triggers unsubscribe
  this.destroy$.complete();
}
// OR: use async pipe in template — it handles this automatically
```

---

## 🚀 Real-World Improvements (Next Steps)

1. **State Management**: Migrate to NgRx for larger apps (actions, reducers, effects, selectors)
2. **SSR**: Add Angular Universal for SEO and faster first paint
3. **PWA**: `ng add @angular/pwa` — offline support, install prompt
4. **Unit Tests**: Use Jasmine + TestBed to test services and components
5. **E2E Tests**: Add Cypress for end-to-end user flow testing
6. **Error Boundary**: Global `ErrorHandler` class + Sentry integration
7. **Auth Refresh**: Token refresh interceptor (silent re-auth with refresh token)
8. **Pagination**: Add `limit` + `offset` params to product API calls
9. **Wishlist**: Another BehaviorSubject service — same pattern as cart
10. **Product Reviews**: POST to `/ratings` endpoint — FormGroup + HttpClient
