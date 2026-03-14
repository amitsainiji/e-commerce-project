# 🛍️ NgShop — Angular E-Commerce Application

A complete, production-grade Angular e-commerce app covering every core Angular concept.

## 🏗 Architecture Overview

```
src/app/
├── core/                    # Singleton services, guards, interceptors (imported ONCE in AppModule)
│   ├── guards/              # AuthGuard — protects private routes
│   ├── interceptors/        # AuthInterceptor — attaches JWT to every HTTP request
│   ├── models/              # TypeScript interfaces (Product, User, Cart, Order)
│   └── services/            # AuthService, ProductService, CartService, OrderService
│
├── shared/                  # Reusable UI (imported in feature modules as needed)
│   ├── components/          # HeaderComponent, SpinnerComponent, ProductCardComponent
│   ├── directives/          # HighlightDirective, LazyImgDirective
│   └── pipes/               # TruncatePipe, CurrencyFormatPipe
│
├── features/                # Lazy-loaded feature modules (each has own routing)
│   ├── auth/                # LoginComponent, RegisterComponent
│   ├── products/            # ProductListComponent, ProductDetailComponent
│   ├── cart/                # CartComponent
│   ├── checkout/            # CheckoutComponent (Reactive Form)
│   └── orders/              # OrderSummaryComponent
│
└── store/                   # BehaviorSubject-based state management
    └── cart.store.ts        # Single source of truth for cart state
```

## 🧠 Why Each Concept Is Used

| Concept | Why |
|---|---|
| **Lazy Loading** | Splits bundle — Auth/Products/Cart load only when navigated to |
| **BehaviorSubject** | Cart count persists across components without NgRx overhead |
| **HTTP Interceptor** | Attaches `Authorization: Bearer <token>` automatically to every request |
| **AuthGuard** | Redirects unauthenticated users away from `/cart`, `/checkout`, `/orders` |
| **Reactive Forms** | Checkout form with built-in validation, easier to test than template-driven |
| **Custom Pipes** | `truncate` for product titles, `currencyFormat` for consistent display |
| **Custom Directives** | `appHighlight` for hover effects, `appLazyImg` for image lazy loading |
| **RxJS Observables** | All HTTP calls return Observables; `combineLatest` for search+filter |

## 🚀 Quick Start

```bash
npm install -g @angular/cli
ng new ng-shop --routing --style=css
# Copy all files from this project
npm install

# Option A: Use FakeStore API (no setup needed)
# Already configured in environment.ts

# Option B: Run JSON Server locally
npm install -g json-server
json-server --watch db.json --port 3000
```

## 🌐 API: FakeStoreAPI
Base URL: `https://fakestoreapi.com`
- `GET /products` — all products
- `GET /products/:id` — single product
- `GET /products/categories` — categories
- `POST /auth/login` — returns JWT token
- `POST /users` — register

## 🗺 Route Map

| URL | Component | Guard |
|---|---|---|
| `/` | Redirect → `/products` | — |
| `/auth/login` | LoginComponent | — |
| `/auth/register` | RegisterComponent | — |
| `/products` | ProductListComponent | — |
| `/products/:id` | ProductDetailComponent | — |
| `/cart` | CartComponent | AuthGuard |
| `/checkout` | CheckoutComponent | AuthGuard |
| `/orders/summary` | OrderSummaryComponent | AuthGuard |
