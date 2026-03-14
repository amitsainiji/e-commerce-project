// ============================================================
// src/app/features/products/product-list/product-list.component.ts
//
// WHY async pipe instead of manual subscribe()?
//   1. Automatically unsubscribes on component destroy (no memory leaks)
//   2. Triggers change detection correctly in OnPush mode
//   3. Less boilerplate — no ngOnDestroy / unsubscribe pattern needed
//
//   BAD (manual):
//     products: Product[] = [];
//     sub = this.productService.filteredProducts$.subscribe(p => this.products = p);
//     ngOnDestroy() { this.sub.unsubscribe(); }
//
//   GOOD (async pipe):
//     products$ = this.productService.filteredProducts$;
//     In template: *ngFor="let p of products$ | async"
// ============================================================

import { Component, OnInit, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ProductService } from '../../../core/services/product.service';
import { CartService } from '../../../core/services/cart.service';
import { Product } from '../../../core/models';

@Component({
  selector: 'app-product-list',
  template: `
    <div class="products-page">

      <!-- Filter Bar -->
      <div class="filter-bar">
        <div class="search-wrap">
          <input
            type="text"
            placeholder="Search products..."
            (input)="onSearch($event)"
            class="search-input"
          />
        </div>

        <select (change)="onCategoryChange($event)" class="filter-select">
          <option value="">All Categories</option>
          <option *ngFor="let cat of categories$ | async" [value]="cat">
            {{ cat | titlecase }}
          </option>
        </select>

        <select (change)="onSortChange($event)" class="filter-select">
          <option value="default">Sort by</option>
          <option value="price-asc">Price: Low → High</option>
          <option value="price-desc">Price: High → Low</option>
          <option value="rating">Top Rated</option>
          <option value="name">Name A–Z</option>
        </select>

        <button (click)="resetFilters()" class="btn-reset">Reset</button>
      </div>

      <!-- Product Grid -->
      <ng-container *ngIf="filteredProducts$ | async as products; else loading">
        <div class="results-count" *ngIf="products.length">
          {{ products.length }} product{{ products.length !== 1 ? 's' : '' }} found
        </div>

        <div class="products-grid" *ngIf="products.length; else noResults">
          <!-- ProductCardComponent is a reusable shared component -->
          <app-product-card
            *ngFor="let product of products; trackBy: trackById"
            [product]="product"
            [isInCart]="cartService.isInCart(product.id)"
            (addToCart)="onAddToCart($event)"
          ></app-product-card>
        </div>

        <ng-template #noResults>
          <div class="empty-state">
            <p>No products match your search. <button (click)="resetFilters()" class="link-btn">Clear filters</button></p>
          </div>
        </ng-template>
      </ng-container>

      <ng-template #loading>
        <div class="products-grid skeleton-grid">
          <div class="skeleton-card" *ngFor="let i of [1,2,3,4,5,6,7,8]"></div>
        </div>
      </ng-template>
    </div>
  `,
  styles: [`
    .products-page { max-width: 1200px; margin: 0 auto; padding: 1.5rem 1rem; }
    .filter-bar {
      display: flex; gap: 0.75rem; align-items: center;
      flex-wrap: wrap; margin-bottom: 1.5rem;
      padding: 1rem; background: white;
      border-radius: 12px; box-shadow: 0 1px 8px rgba(0,0,0,0.06);
    }
    .search-wrap { flex: 1; min-width: 200px; }
    .search-input {
      width: 100%; padding: 0.5rem 0.875rem;
      border: 1.5px solid #e5e7eb; border-radius: 8px;
      font-size: 0.9rem; box-sizing: border-box;
    }
    .search-input:focus { outline: none; border-color: #6366f1; }
    .filter-select {
      padding: 0.5rem 0.875rem; border: 1.5px solid #e5e7eb;
      border-radius: 8px; background: white; font-size: 0.875rem;
      cursor: pointer;
    }
    .btn-reset {
      padding: 0.5rem 1rem; background: #f3f4f6;
      border: 1px solid #e5e7eb; border-radius: 8px;
      cursor: pointer; font-size: 0.875rem;
    }
    .btn-reset:hover { background: #e5e7eb; }
    .results-count { color: #6b7280; font-size: 0.875rem; margin-bottom: 1rem; }
    .products-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: 1.5rem;
    }
    .skeleton-card {
      height: 340px; background: #f3f4f6;
      border-radius: 12px;
      animation: pulse 1.5s ease-in-out infinite;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
    .empty-state { text-align: center; padding: 4rem 1rem; color: #6b7280; }
    .link-btn { background: none; border: none; color: #6366f1; cursor: pointer; text-decoration: underline; }
  `]
})
export class ProductListComponent {

  filteredProducts$: Observable<Product[]>;
  categories$: Observable<string[]>;

  constructor(
    public productService: ProductService,
    public cartService: CartService
  ) {
    this.filteredProducts$ = this.productService.filteredProducts$;
    this.categories$ = this.productService.categories$;
  }

  onSearch(event: Event): void {
    const term = (event.target as HTMLInputElement).value;
    this.productService.setSearchTerm(term);
  }

  onCategoryChange(event: Event): void {
    this.productService.setCategory((event.target as HTMLSelectElement).value);
  }

  onSortChange(event: Event): void {
    this.productService.setSortBy((event.target as HTMLSelectElement).value);
  }

  resetFilters(): void {
    this.productService.resetFilters();
  }

  onAddToCart(product: Product): void {
    this.cartService.addToCart(product);
  }

  // trackBy prevents Angular from re-rendering the entire list when only one item changes
  trackById(_: number, product: Product): number {
    return product.id;
  }
}


// ============================================================
// src/app/features/products/product-detail/product-detail.component.ts
//
// Demonstrates: route params, switchMap, error handling template
// ============================================================

import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { switchMap, catchError } from 'rxjs/operators';
import { EMPTY } from 'rxjs';

@Component({
  selector: 'app-product-detail',
  template: `
    <div class="detail-page" *ngIf="product$ | async as product; else loading">
      <div class="breadcrumb">
        <a routerLink="/products">Products</a> /
        <span>{{ product.category | titlecase }}</span>
      </div>

      <div class="detail-layout">
        <div class="image-section">
          <img [src]="product.image" [alt]="product.title" class="product-img" />
        </div>

        <div class="info-section">
          <span class="category-badge">{{ product.category }}</span>
          <h1>{{ product.title }}</h1>

          <div class="rating-row">
            <app-star-rating [rating]="product.rating.rate"></app-star-rating>
            <span class="review-count">({{ product.rating.count }} reviews)</span>
          </div>

          <div class="price">{{ product.price | currencyFormat }}</div>

          <p class="description">{{ product.description }}</p>

          <div class="actions">
            <div class="qty-control">
              <button (click)="decrementQty()">−</button>
              <span>{{ quantity }}</span>
              <button (click)="incrementQty()">+</button>
            </div>

            <button
              class="btn-cart"
              [class.in-cart]="cartService.isInCart(product.id)"
              (click)="addToCart(product)"
            >
              {{ cartService.isInCart(product.id) ? '✓ In Cart' : 'Add to Cart' }}
            </button>
          </div>

          <!-- Trust badges -->
          <div class="trust-badges">
            <span>🚚 Free shipping over $50</span>
            <span>↩️ 30-day returns</span>
            <span>🔒 Secure checkout</span>
          </div>
        </div>
      </div>
    </div>

    <ng-template #loading>
      <div class="detail-skeleton">Loading product...</div>
    </ng-template>
  `,
  styles: [`
    .detail-page { max-width: 1000px; margin: 2rem auto; padding: 0 1rem; }
    .breadcrumb { font-size: 0.875rem; color: #6b7280; margin-bottom: 1.5rem; }
    .breadcrumb a { color: #6366f1; text-decoration: none; }
    .detail-layout { display: grid; grid-template-columns: 1fr 1fr; gap: 3rem; align-items: start; }
    @media (max-width: 640px) { .detail-layout { grid-template-columns: 1fr; } }
    .product-img {
      width: 100%; max-height: 400px; object-fit: contain;
      padding: 2rem; background: #f8fafc; border-radius: 16px;
    }
    .category-badge {
      display: inline-block; padding: 0.25rem 0.75rem;
      background: #ede9fe; color: #6d28d9; border-radius: 99px;
      font-size: 0.75rem; font-weight: 600; text-transform: uppercase;
      letter-spacing: 0.05em; margin-bottom: 0.75rem;
    }
    h1 { font-size: 1.5rem; font-weight: 700; margin: 0 0 0.75rem; line-height: 1.3; }
    .rating-row { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1rem; }
    .review-count { font-size: 0.875rem; color: #6b7280; }
    .price { font-size: 2rem; font-weight: 800; color: #6366f1; margin: 1rem 0; }
    .description { color: #4b5563; line-height: 1.7; margin-bottom: 1.5rem; }
    .actions { display: flex; gap: 1rem; align-items: center; margin-bottom: 1.5rem; }
    .qty-control {
      display: flex; align-items: center; gap: 1rem;
      border: 1.5px solid #e5e7eb; border-radius: 8px; padding: 0.375rem 0.75rem;
    }
    .qty-control button {
      background: none; border: none; font-size: 1.25rem;
      cursor: pointer; width: 24px; line-height: 1;
    }
    .btn-cart {
      flex: 1; padding: 0.75rem 1.5rem;
      background: #6366f1; color: white; border: none;
      border-radius: 8px; font-size: 1rem; font-weight: 600;
      cursor: pointer; transition: all 0.15s;
    }
    .btn-cart:hover { background: #4f46e5; }
    .btn-cart.in-cart { background: #10b981; }
    .trust-badges { display: flex; flex-direction: column; gap: 0.5rem; }
    .trust-badges span { font-size: 0.875rem; color: #6b7280; }
    .detail-skeleton { padding: 4rem; text-align: center; color: #9ca3af; }
  `]
})
export class ProductDetailComponent implements OnInit {

  product$!: Observable<Product>;
  quantity = 1;

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService,
    public cartService: CartService
  ) {}

  ngOnInit(): void {
    // switchMap: when route param changes, cancel the previous HTTP call
    // catchError: gracefully handle 404 or network errors
    this.product$ = this.route.paramMap.pipe(
      switchMap(params => {
        const id = Number(params.get('id'));
        return this.productService.getProductById(id).pipe(
          catchError(err => {
            console.error('Product not found:', err);
            return EMPTY; // stop the stream without crashing
          })
        );
      })
    );
  }

  incrementQty(): void { this.quantity++; }
  decrementQty(): void { if (this.quantity > 1) this.quantity--; }

  addToCart(product: Product): void {
    this.cartService.addToCart(product, this.quantity);
  }
}
