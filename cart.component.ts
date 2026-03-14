// ============================================================
// src/app/features/cart/cart.component.ts
//
// WHY combine multiple streams with combineLatest?
//   The cart page needs BOTH cart data AND auth state.
//   combineLatest emits whenever EITHER stream emits a new value,
//   always giving us the latest from both.
//
// PATTERN: Smart container + dumb presentational components
//   CartComponent = Smart (knows about services, handles logic)
//   ProductCardComponent = Dumb (only @Input / @Output, no service injection)
// ============================================================

import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, combineLatest } from 'rxjs';
import { map } from 'rxjs/operators';
import { CartService } from '../../../core/services/cart.service';
import { Cart, CartItem } from '../../../core/models';

@Component({
  selector: 'app-cart',
  template: `
    <div class="cart-page">
      <div class="cart-header">
        <h1>Your Cart</h1>
        <button
          *ngIf="(cartService.totalItems$ | async)"
          (click)="clearCart()"
          class="btn-clear"
        >
          Clear all
        </button>
      </div>

      <ng-container *ngIf="cartService.cart$ | async as cart">

        <!-- Empty state -->
        <div class="empty-cart" *ngIf="!cart.items.length">
          <div class="empty-icon">🛒</div>
          <h2>Your cart is empty</h2>
          <p>Looks like you haven't added anything yet.</p>
          <a routerLink="/products" class="btn-shop">Start Shopping</a>
        </div>

        <!-- Cart items -->
        <div class="cart-layout" *ngIf="cart.items.length">
          <div class="cart-items">
            <div
              class="cart-item"
              *ngFor="let item of cart.items; trackBy: trackByProductId"
              appHighlight="#fafafa"
            >
              <img [src]="item.product.image" [alt]="item.product.title" class="item-img" />

              <div class="item-info">
                <a [routerLink]="['/products', item.product.id]" class="item-title">
                  {{ item.product.title | truncate:60 }}
                </a>
                <span class="item-category">{{ item.product.category }}</span>
                <span class="item-unit-price">{{ item.product.price | currencyFormat }} each</span>
              </div>

              <div class="item-controls">
                <div class="qty-row">
                  <button
                    class="qty-btn"
                    (click)="updateQuantity(item, item.quantity - 1)"
                  >−</button>
                  <span class="qty">{{ item.quantity }}</span>
                  <button
                    class="qty-btn"
                    (click)="updateQuantity(item, item.quantity + 1)"
                  >+</button>
                </div>
                <span class="item-total">
                  {{ item.product.price * item.quantity | currencyFormat }}
                </span>
                <button
                  class="btn-remove"
                  (click)="removeItem(item)"
                  title="Remove item"
                >✕</button>
              </div>
            </div>
          </div>

          <!-- Order Summary sidebar -->
          <div class="order-summary">
            <h2>Order Summary</h2>

            <div class="summary-row">
              <span>Subtotal ({{ cart.totalItems }} items)</span>
              <span>{{ cart.totalPrice | currencyFormat }}</span>
            </div>
            <div class="summary-row">
              <span>Shipping</span>
              <span [class.free]="cart.totalPrice >= 50">
                {{ cart.totalPrice >= 50 ? 'FREE' : '$5.99' }}
              </span>
            </div>
            <div class="summary-row" *ngIf="cart.totalPrice < 50">
              <span class="shipping-note">
                Add {{ (50 - cart.totalPrice) | currencyFormat }} more for free shipping
              </span>
            </div>

            <hr class="divider" />

            <div class="summary-row total">
              <span>Total</span>
              <span>{{ getFinalTotal(cart) | currencyFormat }}</span>
            </div>

            <button class="btn-checkout" (click)="proceedToCheckout()">
              Proceed to Checkout →
            </button>

            <a routerLink="/products" class="btn-continue">← Continue Shopping</a>
          </div>
        </div>

      </ng-container>
    </div>
  `,
  styles: [`
    .cart-page { max-width: 1100px; margin: 2rem auto; padding: 0 1rem; }
    .cart-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.5rem; }
    .cart-header h1 { font-size: 1.75rem; font-weight: 700; margin: 0; }
    .btn-clear {
      background: none; border: 1px solid #fca5a5; color: #ef4444;
      padding: 0.4rem 0.875rem; border-radius: 8px; cursor: pointer; font-size: 0.875rem;
    }
    .btn-clear:hover { background: #fef2f2; }
    .empty-cart { text-align: center; padding: 5rem 1rem; }
    .empty-icon { font-size: 4rem; margin-bottom: 1rem; }
    .empty-cart h2 { font-size: 1.5rem; margin: 0 0 0.5rem; }
    .empty-cart p { color: #6b7280; }
    .btn-shop {
      display: inline-block; margin-top: 1.5rem;
      padding: 0.75rem 2rem; background: #6366f1; color: white;
      border-radius: 8px; text-decoration: none; font-weight: 600;
    }
    .cart-layout { display: grid; grid-template-columns: 1fr 340px; gap: 2rem; align-items: start; }
    @media (max-width: 768px) { .cart-layout { grid-template-columns: 1fr; } }
    .cart-items { display: flex; flex-direction: column; gap: 1rem; }
    .cart-item {
      display: grid; grid-template-columns: 80px 1fr auto;
      gap: 1rem; align-items: center;
      background: white; border-radius: 12px; padding: 1rem;
      border: 1.5px solid #f3f4f6; transition: border-color 0.15s;
    }
    .cart-item:hover { border-color: #c4b5fd; }
    .item-img { width: 80px; height: 80px; object-fit: contain; }
    .item-info { display: flex; flex-direction: column; gap: 0.25rem; }
    .item-title { font-weight: 600; color: #111827; text-decoration: none; font-size: 0.9rem; }
    .item-title:hover { color: #6366f1; }
    .item-category { font-size: 0.75rem; color: #8b5cf6; text-transform: capitalize; }
    .item-unit-price { font-size: 0.8rem; color: #9ca3af; }
    .item-controls { display: flex; flex-direction: column; align-items: flex-end; gap: 0.5rem; }
    .qty-row { display: flex; align-items: center; gap: 0.75rem; }
    .qty-btn {
      width: 28px; height: 28px; border-radius: 6px;
      border: 1px solid #e5e7eb; background: #f9fafb;
      cursor: pointer; font-size: 1rem; font-weight: 600;
    }
    .qty-btn:hover { background: #f3f4f6; border-color: #d1d5db; }
    .qty { font-weight: 700; min-width: 20px; text-align: center; }
    .item-total { font-weight: 700; font-size: 1rem; color: #111827; }
    .btn-remove {
      background: none; border: none; color: #d1d5db;
      cursor: pointer; font-size: 0.875rem;
    }
    .btn-remove:hover { color: #ef4444; }
    /* Order summary */
    .order-summary {
      background: white; border-radius: 16px; padding: 1.5rem;
      border: 1.5px solid #f3f4f6; position: sticky; top: 80px;
    }
    .order-summary h2 { font-size: 1.1rem; font-weight: 700; margin: 0 0 1.25rem; }
    .summary-row { display: flex; justify-content: space-between; font-size: 0.9rem; margin-bottom: 0.75rem; }
    .summary-row .free { color: #10b981; font-weight: 700; }
    .shipping-note { font-size: 0.8rem; color: #6b7280; font-style: italic; }
    .divider { border: none; border-top: 1px solid #f3f4f6; margin: 1rem 0; }
    .summary-row.total { font-weight: 800; font-size: 1.1rem; }
    .btn-checkout {
      display: block; width: 100%; padding: 0.875rem;
      background: #6366f1; color: white; border: none;
      border-radius: 10px; font-size: 1rem; font-weight: 700;
      cursor: pointer; margin-top: 1.25rem; transition: background 0.15s;
    }
    .btn-checkout:hover { background: #4f46e5; }
    .btn-continue {
      display: block; text-align: center; margin-top: 0.75rem;
      color: #6b7280; font-size: 0.875rem; text-decoration: none;
    }
    .btn-continue:hover { color: #6366f1; }
  `]
})
export class CartComponent {
  constructor(
    public cartService: CartService,
    private router: Router
  ) {}

  updateQuantity(item: CartItem, newQty: number): void {
    this.cartService.updateQuantity(item.product.id, newQty);
  }

  removeItem(item: CartItem): void {
    this.cartService.removeFromCart(item.product.id);
  }

  clearCart(): void {
    if (confirm('Remove all items from cart?')) {
      this.cartService.clearCart();
    }
  }

  proceedToCheckout(): void {
    this.router.navigate(['/checkout']);
  }

  getFinalTotal(cart: Cart): number {
    const shipping = cart.totalPrice >= 50 ? 0 : 5.99;
    return cart.totalPrice + shipping;
  }

  trackByProductId(_: number, item: CartItem): number {
    return item.product.id;
  }
}
