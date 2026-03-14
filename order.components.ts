// ============================================================
// src/app/features/orders/order-summary.component.ts
// ============================================================

import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { OrderService } from '../../../core/services/loading-order.service';
import { Order } from '../../../core/models';

@Component({
  selector: 'app-order-summary',
  template: `
    <div class="summary-page">

      <ng-container *ngIf="order; else noOrder">

        <!-- Success banner -->
        <div class="success-banner">
          <div class="check-circle">✓</div>
          <div>
            <h1>Order Confirmed!</h1>
            <p>Order #{{ order.id }} has been placed successfully.</p>
          </div>
        </div>

        <!-- Order meta -->
        <div class="meta-grid">
          <div class="meta-card">
            <span class="meta-label">Order Date</span>
            <span class="meta-value">{{ order.createdAt | date:'mediumDate' }}</span>
          </div>
          <div class="meta-card">
            <span class="meta-label">Status</span>
            <span class="meta-value status">{{ order.status | titlecase }}</span>
          </div>
          <div class="meta-card">
            <span class="meta-label">Payment</span>
            <span class="meta-value">{{ order.shipping.paymentMethod === 'card' ? 'Credit Card' : 'Cash on Delivery' }}</span>
          </div>
          <div class="meta-card">
            <span class="meta-label">Total</span>
            <span class="meta-value price">{{ order.totalPrice | currencyFormat }}</span>
          </div>
        </div>

        <!-- Items -->
        <div class="section">
          <h2>Items Ordered</h2>
          <div class="items-list">
            <div class="order-item" *ngFor="let item of order.items">
              <img [src]="item.product.image" [alt]="item.product.title" />
              <div class="order-item-info">
                <span class="item-name">{{ item.product.title | truncate:60 }}</span>
                <span class="item-qty">Quantity: {{ item.quantity }}</span>
              </div>
              <span class="item-subtotal">{{ item.product.price * item.quantity | currencyFormat }}</span>
            </div>
          </div>
        </div>

        <!-- Shipping address -->
        <div class="section">
          <h2>Shipping Address</h2>
          <div class="address-card">
            <strong>{{ order.shipping.firstName }} {{ order.shipping.lastName }}</strong><br />
            {{ order.shipping.address }}<br />
            {{ order.shipping.city }}, {{ order.shipping.zip }}<br />
            {{ order.shipping.country }}<br />
            <a href="mailto:{{ order.shipping.email }}">{{ order.shipping.email }}</a>
          </div>
        </div>

        <!-- Actions -->
        <div class="actions">
          <a routerLink="/products" class="btn-primary">Continue Shopping</a>
          <button (click)="printOrder()" class="btn-secondary">🖨 Print Receipt</button>
        </div>

      </ng-container>

      <!-- No order in session -->
      <ng-template #noOrder>
        <div class="empty-state">
          <p>No recent order found.</p>
          <a routerLink="/products" class="btn-primary">Go Shopping</a>
        </div>
      </ng-template>

    </div>
  `,
  styles: [`
    .summary-page { max-width: 800px; margin: 2rem auto; padding: 0 1rem; }
    .success-banner {
      display: flex; align-items: center; gap: 1.5rem;
      background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 16px;
      padding: 1.5rem 2rem; margin-bottom: 2rem;
    }
    .check-circle {
      width: 56px; height: 56px; border-radius: 50%;
      background: #10b981; color: white; font-size: 1.5rem;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .success-banner h1 { font-size: 1.5rem; font-weight: 800; margin: 0 0 0.25rem; color: #065f46; }
    .success-banner p { margin: 0; color: #047857; }
    .meta-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 1rem; margin-bottom: 2rem; }
    .meta-card {
      background: white; border-radius: 12px; padding: 1rem 1.25rem;
      border: 1.5px solid #f3f4f6; display: flex; flex-direction: column; gap: 0.25rem;
    }
    .meta-label { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: #9ca3af; }
    .meta-value { font-weight: 700; color: #111827; }
    .meta-value.status { color: #10b981; }
    .meta-value.price { color: #6366f1; font-size: 1.1rem; }
    .section { background: white; border-radius: 16px; padding: 1.5rem; border: 1.5px solid #f3f4f6; margin-bottom: 1.5rem; }
    .section h2 { font-size: 1.1rem; font-weight: 700; margin: 0 0 1rem; }
    .items-list { display: flex; flex-direction: column; gap: 0.875rem; }
    .order-item { display: flex; align-items: center; gap: 1rem; }
    .order-item img { width: 56px; height: 56px; object-fit: contain; background: #f8fafc; border-radius: 8px; padding: 4px; }
    .order-item-info { flex: 1; display: flex; flex-direction: column; gap: 0.2rem; }
    .item-name { font-size: 0.9rem; font-weight: 500; }
    .item-qty { font-size: 0.8rem; color: #9ca3af; }
    .item-subtotal { font-weight: 700; white-space: nowrap; }
    .address-card { line-height: 1.8; color: #374151; }
    .address-card a { color: #6366f1; text-decoration: none; }
    .actions { display: flex; gap: 1rem; margin-top: 2rem; }
    .btn-primary {
      padding: 0.875rem 2rem; background: #6366f1; color: white;
      border-radius: 10px; text-decoration: none; font-weight: 700; border: none; cursor: pointer;
    }
    .btn-primary:hover { background: #4f46e5; }
    .btn-secondary {
      padding: 0.875rem 1.5rem; background: white;
      border: 1.5px solid #e5e7eb; border-radius: 10px;
      font-weight: 600; cursor: pointer;
    }
    .btn-secondary:hover { background: #f9fafb; }
    .empty-state { text-align: center; padding: 4rem; }
    @media print {
      .actions, app-header, app-footer { display: none !important; }
    }
  `]
})
export class OrderSummaryComponent implements OnInit {
  order: Order | null = null;

  constructor(
    private orderService: OrderService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Try BehaviorSubject first, then session fallback
    this.order = this.orderService['orderSubject'].value
      ?? this.orderService.getLastOrder();

    if (!this.order) {
      // No order in memory — redirect gracefully
      setTimeout(() => this.router.navigate(['/products']), 3000);
    }
  }

  printOrder(): void {
    window.print();
  }
}


// ============================================================
// src/app/shared/components/spinner/spinner.component.ts
//
// WHY a global spinner?
//   The LoadingInterceptor tracks ALL HTTP requests.
//   The SpinnerComponent subscribes to LoadingService.loading$
//   and shows/hides based on that stream.
//   No component needs to manage its own loading boolean.
// ============================================================

import { Component } from '@angular/core';
import { LoadingService } from '../../../core/services/loading-order.service';

@Component({
  selector: 'app-spinner',
  template: `
    <div class="spinner-overlay" *ngIf="loadingService.loading$ | async">
      <div class="spinner-ring">
        <div></div><div></div><div></div><div></div>
      </div>
    </div>
  `,
  styles: [`
    .spinner-overlay {
      position: fixed; inset: 0; z-index: 9999;
      background: rgba(255,255,255,0.75);
      display: flex; align-items: center; justify-content: center;
      backdrop-filter: blur(2px);
    }
    .spinner-ring {
      position: relative; width: 48px; height: 48px;
    }
    .spinner-ring div {
      box-sizing: border-box;
      display: block; position: absolute;
      width: 48px; height: 48px;
      border: 4px solid #6366f1;
      border-radius: 50%;
      animation: spin 1.2s cubic-bezier(0.5, 0, 0.5, 1) infinite;
      border-color: #6366f1 transparent transparent transparent;
    }
    .spinner-ring div:nth-child(1) { animation-delay: -0.45s; }
    .spinner-ring div:nth-child(2) { animation-delay: -0.3s; }
    .spinner-ring div:nth-child(3) { animation-delay: -0.15s; }
    @keyframes spin {
      0%   { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `]
})
export class SpinnerComponent {
  constructor(public loadingService: LoadingService) {}
}


// ============================================================
// src/app/shared/components/star-rating/star-rating.component.ts
// Reusable visual star rating — no pipe needed, renders SVG stars
// ============================================================

import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-star-rating',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stars" [title]="rating + ' out of 5'">
      <span
        *ngFor="let star of stars; let i = index"
        class="star"
        [class.filled]="i < fullStars"
        [class.half]="i === fullStars && hasHalf"
      >★</span>
    </div>
  `,
  styles: [`
    .stars { display: flex; gap: 1px; }
    .star { font-size: 0.875rem; color: #d1d5db; }
    .star.filled { color: #f59e0b; }
    .star.half { color: #fbbf24; opacity: 0.6; }
  `]
})
export class StarRatingComponent {
  @Input() rating = 0;
  stars = [1, 2, 3, 4, 5];

  get fullStars(): number { return Math.floor(this.rating); }
  get hasHalf(): boolean { return (this.rating % 1) >= 0.5; }
}
