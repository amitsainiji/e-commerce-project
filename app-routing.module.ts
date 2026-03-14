// ============================================================
// src/app/app-routing.module.ts
//
// WHY Lazy Loading?
//   Without lazy loading, Angular compiles ALL modules into main.js.
//   A user visiting /products doesn't need the Checkout code yet.
//
//   loadChildren() with dynamic import() creates separate chunk files:
//     main.js        — core app shell
//     auth.js        — only downloaded when user visits /auth/*
//     products.js    — only downloaded when user visits /products/*
//     cart.js        — only downloaded when visiting /cart or /checkout
//
//   Result: 40-60% smaller initial bundle = faster first load.
//
// REAL-WORLD TIP:
//   In Angular 14+, use standalone components + loadComponent() for
//   even more granular lazy loading. Modules are still valid and common.
// ============================================================

import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
import { NoAuthGuard } from './core/guards/auth.guard';

const routes: Routes = [
  // Default redirect
  {
    path: '',
    redirectTo: 'products',
    pathMatch: 'full'
  },

  // ── Auth Module (lazy) ──────────────────────────────────────────────────────
  // NoAuthGuard: logged-in users can't access login/register
  {
    path: 'auth',
    canActivate: [NoAuthGuard],
    loadChildren: () =>
      import('./features/auth/auth.module').then(m => m.AuthModule)
  },

  // ── Products Module (lazy, public) ─────────────────────────────────────────
  {
    path: 'products',
    loadChildren: () =>
      import('./features/products/products.module').then(m => m.ProductsModule)
  },

  // ── Cart Module (lazy, auth required) ──────────────────────────────────────
  {
    path: 'cart',
    canActivate: [AuthGuard],
    loadChildren: () =>
      import('./features/cart/cart.module').then(m => m.CartModule)
  },

  // ── Checkout (lazy, auth required) ─────────────────────────────────────────
  {
    path: 'checkout',
    canActivate: [AuthGuard],
    loadChildren: () =>
      import('./features/checkout/checkout.module').then(m => m.CheckoutModule)
  },

  // ── Orders (lazy, auth required) ───────────────────────────────────────────
  {
    path: 'orders',
    canActivate: [AuthGuard],
    loadChildren: () =>
      import('./features/orders/orders.module').then(m => m.OrdersModule)
  },

  // ── 404 fallback ────────────────────────────────────────────────────────────
  {
    path: '**',
    redirectTo: 'products'
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, {
    scrollPositionRestoration: 'top',  // scroll to top on navigation
    anchorScrolling: 'enabled'
  })],
  exports: [RouterModule]
})
export class AppRoutingModule {}


// ============================================================
// src/app/features/auth/auth-routing.module.ts (child routes)
// ============================================================

/*
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register.component';

const routes: Routes = [
  { path: 'login',    component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: '',         redirectTo: 'login', pathMatch: 'full' }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AuthRoutingModule {}
*/


// ============================================================
// src/app/features/products/products-routing.module.ts
// ============================================================

/*
const routes: Routes = [
  { path: '',    component: ProductListComponent },
  { path: ':id', component: ProductDetailComponent }
];
*/
