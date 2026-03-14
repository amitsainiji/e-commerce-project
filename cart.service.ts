// ============================================================
// src/app/core/services/cart.service.ts
//
// WHY BehaviorSubject for cart state?
//   - The cart badge in the header, the cart page, and the checkout page
//     ALL need the same cart data. With BehaviorSubject, we have ONE source
//     of truth — no prop drilling, no duplicated state.
//
// PATTERN: Pure functions + immutable updates
//   - Never mutate the existing array. Always create a new array with spread.
//   - This makes change detection reliable and debugging easier.
//     Bad:  this.cartState.items.push(item)
//     Good: [...this.cartState.items, item]
// ============================================================

import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Cart, CartItem, Product } from '../models';

const CART_KEY = 'ng_shop_cart';

@Injectable({ providedIn: 'root' })
export class CartService {

  private initialCart: Cart = this.loadCartFromStorage();

  // Single source of truth for cart state
  private cartSubject = new BehaviorSubject<Cart>(this.initialCart);

  // Public streams — components subscribe to these
  cart$:       Observable<Cart>   = this.cartSubject.asObservable();
  totalItems$: Observable<number> = this.cart$.pipe(map(c => c.totalItems));
  totalPrice$: Observable<number> = this.cart$.pipe(map(c => c.totalPrice));

  // ─── Add / Update ─────────────────────────────────────────────────────────────

  addToCart(product: Product, quantity = 1): void {
    const current = this.cartSubject.value;
    const existingIndex = current.items.findIndex(i => i.product.id === product.id);

    let updatedItems: CartItem[];

    if (existingIndex >= 0) {
      // Product already in cart — increase quantity
      updatedItems = current.items.map((item, idx) =>
        idx === existingIndex
          ? { ...item, quantity: item.quantity + quantity }
          : item
      );
    } else {
      // New product — append to array
      updatedItems = [...current.items, { product, quantity }];
    }

    this.emitUpdate(updatedItems);
  }

  updateQuantity(productId: number, quantity: number): void {
    if (quantity <= 0) {
      this.removeFromCart(productId);
      return;
    }

    const updatedItems = this.cartSubject.value.items.map(item =>
      item.product.id === productId ? { ...item, quantity } : item
    );
    this.emitUpdate(updatedItems);
  }

  removeFromCart(productId: number): void {
    const updatedItems = this.cartSubject.value.items.filter(
      item => item.product.id !== productId
    );
    this.emitUpdate(updatedItems);
  }

  clearCart(): void {
    this.emitUpdate([]);
    localStorage.removeItem(CART_KEY);
  }

  isInCart(productId: number): boolean {
    return this.cartSubject.value.items.some(i => i.product.id === productId);
  }

  getItemCount(productId: number): number {
    return this.cartSubject.value.items.find(i => i.product.id === productId)?.quantity ?? 0;
  }

  // ─── Private ──────────────────────────────────────────────────────────────────

  private emitUpdate(items: CartItem[]): void {
    const newCart = this.buildCart(items);
    this.cartSubject.next(newCart);
    localStorage.setItem(CART_KEY, JSON.stringify(newCart)); // persist across refresh
  }

  private buildCart(items: CartItem[]): Cart {
    return {
      items,
      totalItems: items.reduce((sum, i) => sum + i.quantity, 0),
      totalPrice: items.reduce((sum, i) => sum + i.product.price * i.quantity, 0)
    };
  }

  private loadCartFromStorage(): Cart {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : { items: [], totalItems: 0, totalPrice: 0 };
    } catch {
      return { items: [], totalItems: 0, totalPrice: 0 };
    }
  }
}
