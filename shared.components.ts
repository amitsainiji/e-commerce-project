// ============================================================
// src/app/shared/components/product-card/product-card.component.ts
//
// WHY a shared ProductCard component?
//   The product card appears on the product list page AND potentially
//   on a "recommended products" section elsewhere. Reusable = DRY.
//
// @Input / @Output pattern:
//   - @Input: parent passes data DOWN to child (product data)
//   - @Output: child emits events UP to parent (add to cart clicked)
//   Never let the child talk to services directly for actions that
//   affect shared state — the parent decides what to do.
// ============================================================

import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { Product } from '../../../core/models';

@Component({
  selector: 'app-product-card',
  // ChangeDetectionStrategy.OnPush: re-renders ONLY when @Input reference changes.
  // Default mode checks every component on every browser event — wasteful.
  // OnPush makes the component "opt in" to change detection — much faster.
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="card"
      appHighlight="#f5f3ff"
      [routerLink]="['/products', product.id]"
    >
      <div class="img-wrap">
        <!-- Custom directive: lazy loads the image -->
        <img appLazyImg [src]="product.image" [alt]="product.title" />
        <span class="badge" *ngIf="product.rating.rate >= 4.5">⭐ Top Rated</span>
      </div>

      <div class="card-body">
        <span class="category">{{ product.category }}</span>
        <!-- Custom pipe: truncates long product titles -->
        <h3 class="title">{{ product.title | truncate:50 }}</h3>

        <div class="rating">
          <span class="stars">{{ product.rating.rate | starRating }}</span>
          <span class="count">({{ product.rating.count }})</span>
        </div>

        <div class="footer">
          <!-- Custom pipe: formats number as currency -->
          <span class="price">{{ product.price | currencyFormat }}</span>
          <button
            class="btn-add"
            [class.added]="isInCart"
            (click)="onAddToCart($event)"
          >
            {{ isInCart ? '✓' : '+' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .card {
      background: white; border-radius: 16px;
      overflow: hidden; cursor: pointer;
      border: 1.5px solid transparent;
      transition: all 0.2s ease;
      box-shadow: 0 1px 6px rgba(0,0,0,0.06);
      display: flex; flex-direction: column;
    }
    .card:hover {
      border-color: #c4b5fd;
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(99,102,241,0.12);
    }
    .img-wrap {
      position: relative; height: 200px;
      background: #f8fafc; display: flex;
      align-items: center; justify-content: center; padding: 1rem;
    }
    .img-wrap img { max-height: 160px; max-width: 100%; object-fit: contain; }
    .badge {
      position: absolute; top: 10px; left: 10px;
      background: #fef3c7; color: #92400e;
      font-size: 0.7rem; font-weight: 700;
      padding: 0.2rem 0.5rem; border-radius: 99px;
    }
    .card-body { padding: 1rem; flex: 1; display: flex; flex-direction: column; gap: 0.4rem; }
    .category { font-size: 0.7rem; color: #8b5cf6; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
    .title { font-size: 0.9rem; font-weight: 600; color: #111827; line-height: 1.4; margin: 0; }
    .rating { display: flex; align-items: center; gap: 0.35rem; }
    .stars { color: #f59e0b; font-size: 0.75rem; }
    .count { font-size: 0.75rem; color: #9ca3af; }
    .footer { display: flex; align-items: center; justify-content: space-between; margin-top: auto; padding-top: 0.75rem; }
    .price { font-size: 1.1rem; font-weight: 800; color: #1f2937; }
    .btn-add {
      width: 36px; height: 36px; border-radius: 8px;
      background: #6366f1; color: white; border: none;
      font-size: 1.2rem; cursor: pointer; transition: all 0.15s;
      display: flex; align-items: center; justify-content: center;
    }
    .btn-add:hover { background: #4f46e5; transform: scale(1.05); }
    .btn-add.added { background: #10b981; }
  `]
})
export class ProductCardComponent {
  @Input() product!: Product;
  @Input() isInCart = false;
  @Output() addToCart = new EventEmitter<Product>();

  onAddToCart(event: Event): void {
    event.stopPropagation(); // prevent card click (navigating to detail)
    this.addToCart.emit(this.product);
  }
}


// ============================================================
// src/app/shared/components/header/header.component.ts
//
// WHY async pipe for cart count?
//   cartService.totalItems$ is a BehaviorSubject stream.
//   async pipe subscribes, auto-unsubscribes on destroy.
//   No need for ngOnDestroy or manual subscription cleanup.
// ============================================================

import { Component } from '@angular/core';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-header',
  template: `
    <header class="header">
      <div class="header-inner">
        <a routerLink="/products" class="logo">
          🛍️ <strong>NgShop</strong>
        </a>

        <nav class="nav">
          <a routerLink="/products" routerLinkActive="active">Products</a>
          <a *ngIf="authService.isLoggedIn$ | async" routerLink="/orders" routerLinkActive="active">Orders</a>
        </nav>

        <div class="header-actions">
          <!-- Cart icon with live badge from BehaviorSubject -->
          <a routerLink="/cart" class="cart-btn">
            🛒
            <span class="badge" *ngIf="(cartService.totalItems$ | async) as count">
              {{ count }}
            </span>
          </a>

          <ng-container *ngIf="authService.currentUser$ | async as user; else loginBtn">
            <div class="user-menu" appClickOutside (clickedOutside)="menuOpen = false">
              <button class="avatar-btn" (click)="menuOpen = !menuOpen">
                {{ user.username[0].toUpperCase() }}
              </button>
              <div class="dropdown" *ngIf="menuOpen">
                <span class="user-name">{{ user.username }}</span>
                <hr />
                <button (click)="logout()">Sign out</button>
              </div>
            </div>
          </ng-container>

          <ng-template #loginBtn>
            <a routerLink="/auth/login" class="btn-login">Sign In</a>
          </ng-template>
        </div>
      </div>
    </header>
  `,
  styles: [`
    .header {
      position: sticky; top: 0; z-index: 100;
      background: white; border-bottom: 1px solid #f3f4f6;
      box-shadow: 0 1px 8px rgba(0,0,0,0.06);
    }
    .header-inner {
      max-width: 1200px; margin: 0 auto;
      padding: 0.875rem 1rem;
      display: flex; align-items: center; gap: 2rem;
    }
    .logo { font-size: 1.25rem; text-decoration: none; color: #111827; }
    .nav { display: flex; gap: 1.5rem; flex: 1; }
    .nav a { text-decoration: none; color: #6b7280; font-weight: 500; transition: color 0.15s; }
    .nav a:hover, .nav a.active { color: #6366f1; }
    .header-actions { display: flex; align-items: center; gap: 1rem; }
    .cart-btn { position: relative; font-size: 1.25rem; text-decoration: none; }
    .badge {
      position: absolute; top: -6px; right: -8px;
      background: #ef4444; color: white;
      font-size: 0.65rem; font-weight: 700;
      min-width: 18px; height: 18px; border-radius: 99px;
      display: flex; align-items: center; justify-content: center; padding: 0 4px;
    }
    .avatar-btn {
      width: 36px; height: 36px; border-radius: 50%;
      background: #6366f1; color: white; border: none;
      font-weight: 700; cursor: pointer;
    }
    .user-menu { position: relative; }
    .dropdown {
      position: absolute; right: 0; top: calc(100% + 8px);
      background: white; border-radius: 12px;
      border: 1px solid #e5e7eb;
      box-shadow: 0 8px 24px rgba(0,0,0,0.12);
      min-width: 160px; padding: 0.5rem;
    }
    .user-name { display: block; font-weight: 600; padding: 0.5rem 0.75rem; font-size: 0.875rem; }
    .dropdown hr { border: none; border-top: 1px solid #f3f4f6; margin: 0.25rem 0; }
    .dropdown button {
      width: 100%; text-align: left; padding: 0.5rem 0.75rem;
      background: none; border: none; border-radius: 8px;
      cursor: pointer; color: #ef4444; font-weight: 500;
    }
    .dropdown button:hover { background: #fef2f2; }
    .btn-login {
      padding: 0.5rem 1rem; background: #6366f1; color: white;
      border-radius: 8px; text-decoration: none; font-weight: 500; font-size: 0.875rem;
    }
  `]
})
export class HeaderComponent {
  menuOpen = false;

  constructor(
    public authService: AuthService,
    public cartService: CartService
  ) {}

  logout(): void {
    this.menuOpen = false;
    this.authService.logout();
  }
}
