// ============================================================
// src/app/features/checkout/checkout.component.ts
//
// WHY Reactive Forms for checkout?
//   - Multi-step form with conditional fields (card vs COD payment)
//   - Cross-field validation possible (card number + expiry + CVV)
//   - valueChanges as Observable → can auto-save draft to localStorage
//   - Entire form state is a plain JS object — easy to serialize and POST
//
// REAL-WORLD TIP: For very large checkout forms, split into sub-FormGroups:
//   this.checkoutForm = fb.group({
//     shipping: fb.group({ ... }),
//     billing: fb.group({ ... }),
//     payment: fb.group({ ... })
//   })
//   Access: this.checkoutForm.get('shipping.firstName')
// ============================================================

import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil, tap } from 'rxjs/operators';
import { CartService } from '../../../core/services/cart.service';
import { OrderService } from '../../../core/services/loading-order.service';
import { Cart } from '../../../core/models';

@Component({
  selector: 'app-checkout',
  template: `
    <div class="checkout-page">
      <h1>Checkout</h1>

      <div class="checkout-layout">

        <!-- LEFT: Form -->
        <div class="form-section">

          <!-- Step indicator -->
          <div class="steps">
            <div class="step" [class.active]="currentStep >= 1" [class.done]="currentStep > 1">
              <span class="step-num">1</span> Shipping
            </div>
            <div class="step-line"></div>
            <div class="step" [class.active]="currentStep >= 2" [class.done]="currentStep > 2">
              <span class="step-num">2</span> Payment
            </div>
            <div class="step-line"></div>
            <div class="step" [class.active]="currentStep >= 3">
              <span class="step-num">3</span> Review
            </div>
          </div>

          <form [formGroup]="checkoutForm" (ngSubmit)="onSubmit()">

            <!-- ── STEP 1: Shipping ───────────────────────────── -->
            <div class="form-step" *ngIf="currentStep === 1">
              <h2>Shipping Information</h2>

              <div class="form-row">
                <div class="form-group">
                  <label>First Name *</label>
                  <input formControlName="firstName" type="text" />
                  <span class="err" *ngIf="isInvalid('firstName')">Required</span>
                </div>
                <div class="form-group">
                  <label>Last Name *</label>
                  <input formControlName="lastName" type="text" />
                  <span class="err" *ngIf="isInvalid('lastName')">Required</span>
                </div>
              </div>

              <div class="form-group">
                <label>Email Address *</label>
                <input formControlName="email" type="email" />
                <span class="err" *ngIf="isInvalid('email')">Valid email required</span>
              </div>

              <div class="form-group">
                <label>Street Address *</label>
                <input formControlName="address" type="text" placeholder="123 Main St" />
                <span class="err" *ngIf="isInvalid('address')">Required</span>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label>City *</label>
                  <input formControlName="city" type="text" />
                  <span class="err" *ngIf="isInvalid('city')">Required</span>
                </div>
                <div class="form-group">
                  <label>ZIP Code *</label>
                  <input formControlName="zip" type="text" />
                  <span class="err" *ngIf="isInvalid('zip')">5-digit ZIP required</span>
                </div>
                <div class="form-group">
                  <label>Country *</label>
                  <select formControlName="country">
                    <option value="US">United States</option>
                    <option value="CA">Canada</option>
                    <option value="GB">United Kingdom</option>
                    <option value="AU">Australia</option>
                    <option value="IN">India</option>
                  </select>
                </div>
              </div>

              <button type="button" class="btn-next" (click)="nextStep()">
                Continue to Payment →
              </button>
            </div>

            <!-- ── STEP 2: Payment ───────────────────────────── -->
            <div class="form-step" *ngIf="currentStep === 2">
              <h2>Payment Method</h2>

              <div class="payment-options">
                <label class="payment-option" [class.selected]="checkoutForm.get('paymentMethod')?.value === 'card'">
                  <input type="radio" formControlName="paymentMethod" value="card" />
                  💳 Credit / Debit Card
                </label>
                <label class="payment-option" [class.selected]="checkoutForm.get('paymentMethod')?.value === 'cod'">
                  <input type="radio" formControlName="paymentMethod" value="cod" />
                  💵 Cash on Delivery
                </label>
              </div>

              <!-- Conditional card fields — shown only when 'card' is selected -->
              <div class="card-fields"
                *ngIf="checkoutForm.get('paymentMethod')?.value === 'card'"
              >
                <div class="form-group">
                  <label>Card Number</label>
                  <input formControlName="cardNumber" type="text" placeholder="1234 5678 9012 3456" maxlength="19" />
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label>Expiry Date</label>
                    <input formControlName="cardExpiry" type="text" placeholder="MM/YY" maxlength="5" />
                  </div>
                  <div class="form-group">
                    <label>CVV</label>
                    <input formControlName="cardCvv" type="text" placeholder="123" maxlength="4" />
                  </div>
                </div>
              </div>

              <div class="step-nav">
                <button type="button" class="btn-back" (click)="prevStep()">← Back</button>
                <button type="button" class="btn-next" (click)="nextStep()">Review Order →</button>
              </div>
            </div>

            <!-- ── STEP 3: Review & Place Order ─────────────── -->
            <div class="form-step" *ngIf="currentStep === 3">
              <h2>Order Review</h2>

              <div class="review-section">
                <h3>Shipping to</h3>
                <p>
                  {{ checkoutForm.value.firstName }} {{ checkoutForm.value.lastName }}<br>
                  {{ checkoutForm.value.address }}<br>
                  {{ checkoutForm.value.city }}, {{ checkoutForm.value.zip }} {{ checkoutForm.value.country }}<br>
                  {{ checkoutForm.value.email }}
                </p>
              </div>

              <div class="review-section">
                <h3>Payment</h3>
                <p>{{ checkoutForm.value.paymentMethod === 'card' ? '💳 Credit Card' : '💵 Cash on Delivery' }}</p>
              </div>

              <div class="api-error" *ngIf="errorMsg">{{ errorMsg }}</div>

              <div class="step-nav">
                <button type="button" class="btn-back" (click)="prevStep()">← Back</button>
                <button type="submit" class="btn-place" [disabled]="isSubmitting">
                  {{ isSubmitting ? 'Placing order...' : 'Place Order ✓' }}
                </button>
              </div>
            </div>

          </form>
        </div>

        <!-- RIGHT: Cart summary -->
        <div class="summary-panel">
          <h2>Your Order</h2>
          <ng-container *ngIf="cartService.cart$ | async as cart">
            <div class="summary-items">
              <div class="summary-item" *ngFor="let item of cart.items">
                <img [src]="item.product.image" [alt]="item.product.title" />
                <div class="summary-item-info">
                  <span>{{ item.product.title | truncate:40 }}</span>
                  <span class="qty-label">× {{ item.quantity }}</span>
                </div>
                <span class="item-price">{{ item.product.price * item.quantity | currencyFormat }}</span>
              </div>
            </div>
            <hr />
            <div class="summary-total">
              <span>Total</span>
              <span class="total-price">{{ cart.totalPrice | currencyFormat }}</span>
            </div>
          </ng-container>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .checkout-page { max-width: 1100px; margin: 2rem auto; padding: 0 1rem; }
    h1 { font-size: 1.75rem; font-weight: 700; margin-bottom: 2rem; }
    .checkout-layout { display: grid; grid-template-columns: 1fr 340px; gap: 2rem; align-items: start; }
    @media (max-width: 768px) { .checkout-layout { grid-template-columns: 1fr; } }

    /* Steps */
    .steps { display: flex; align-items: center; margin-bottom: 2rem; }
    .step {
      display: flex; align-items: center; gap: 0.5rem;
      font-size: 0.875rem; color: #9ca3af; font-weight: 500;
    }
    .step.active { color: #6366f1; }
    .step.done { color: #10b981; }
    .step-num {
      width: 24px; height: 24px; border-radius: 50%;
      background: #e5e7eb; display: flex; align-items: center; justify-content: center;
      font-size: 0.75rem; font-weight: 700;
    }
    .step.active .step-num { background: #6366f1; color: white; }
    .step.done .step-num { background: #10b981; color: white; }
    .step-line { flex: 1; height: 1px; background: #e5e7eb; margin: 0 0.75rem; }

    /* Form */
    .form-section { background: white; border-radius: 16px; padding: 2rem; border: 1.5px solid #f3f4f6; }
    .form-step h2 { font-size: 1.25rem; font-weight: 700; margin: 0 0 1.5rem; }
    .form-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 1rem; }
    .form-group { margin-bottom: 1rem; }
    .form-group label { display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.375rem; }
    input, select {
      width: 100%; padding: 0.625rem 0.875rem;
      border: 1.5px solid #e5e7eb; border-radius: 8px;
      font-size: 0.9rem; box-sizing: border-box;
      transition: border-color 0.15s;
    }
    input:focus, select:focus { outline: none; border-color: #6366f1; }
    .err { font-size: 0.75rem; color: #ef4444; margin-top: 0.25rem; display: block; }

    /* Payment */
    .payment-options { display: flex; flex-direction: column; gap: 0.75rem; margin-bottom: 1.5rem; }
    .payment-option {
      display: flex; align-items: center; gap: 0.75rem;
      padding: 1rem; border: 1.5px solid #e5e7eb; border-radius: 10px;
      cursor: pointer; transition: all 0.15s; font-weight: 500;
    }
    .payment-option.selected { border-color: #6366f1; background: #f5f3ff; }
    .payment-option input { width: auto; }
    .card-fields { padding: 1rem; background: #f9fafb; border-radius: 10px; margin-bottom: 1rem; }

    /* Navigation */
    .step-nav { display: flex; gap: 1rem; margin-top: 1.5rem; }
    .btn-next, .btn-place {
      flex: 1; padding: 0.875rem; background: #6366f1; color: white;
      border: none; border-radius: 10px; font-size: 1rem; font-weight: 700;
      cursor: pointer; transition: background 0.15s;
    }
    .btn-next:hover, .btn-place:hover { background: #4f46e5; }
    .btn-place:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-back {
      padding: 0.875rem 1.25rem; background: #f3f4f6;
      border: 1px solid #e5e7eb; border-radius: 10px;
      font-weight: 600; cursor: pointer;
    }
    .btn-back:hover { background: #e5e7eb; }

    /* Review section */
    .review-section { padding: 1rem; background: #f9fafb; border-radius: 10px; margin-bottom: 1rem; }
    .review-section h3 { font-size: 0.875rem; text-transform: uppercase; letter-spacing: 0.05em; color: #6b7280; margin: 0 0 0.5rem; }
    .review-section p { margin: 0; line-height: 1.7; font-size: 0.9rem; }

    /* Summary panel */
    .summary-panel {
      background: white; border-radius: 16px; padding: 1.5rem;
      border: 1.5px solid #f3f4f6; position: sticky; top: 80px;
    }
    .summary-panel h2 { font-size: 1.1rem; font-weight: 700; margin: 0 0 1rem; }
    .summary-items { display: flex; flex-direction: column; gap: 0.75rem; }
    .summary-item { display: flex; align-items: center; gap: 0.75rem; }
    .summary-item img { width: 48px; height: 48px; object-fit: contain; background: #f8fafc; border-radius: 8px; padding: 4px; }
    .summary-item-info { flex: 1; font-size: 0.8rem; }
    .qty-label { color: #9ca3af; }
    .item-price { font-weight: 600; font-size: 0.875rem; white-space: nowrap; }
    .summary-panel hr { border: none; border-top: 1px solid #f3f4f6; margin: 1rem 0; }
    .summary-total { display: flex; justify-content: space-between; font-weight: 700; }
    .total-price { color: #6366f1; font-size: 1.1rem; }

    .api-error {
      background: #fef2f2; border: 1px solid #fca5a5;
      border-radius: 8px; padding: 0.75rem 1rem;
      color: #dc2626; font-size: 0.875rem; margin-bottom: 1rem;
    }
  `]
})
export class CheckoutComponent implements OnInit, OnDestroy {

  checkoutForm!: FormGroup;
  currentStep = 1;
  isSubmitting = false;
  errorMsg = '';

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    public cartService: CartService,
    private orderService: OrderService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.checkoutForm = this.fb.group({
      // Shipping
      firstName:     ['', Validators.required],
      lastName:      ['', Validators.required],
      email:         ['', [Validators.required, Validators.email]],
      address:       ['', Validators.required],
      city:          ['', Validators.required],
      zip:           ['', [Validators.required, Validators.pattern(/^\d{5}$/)]],
      country:       ['US', Validators.required],
      // Payment
      paymentMethod: ['card'],
      cardNumber:    [''],
      cardExpiry:    [''],
      cardCvv:       [''],
    });

    // Auto-save form draft to localStorage as user types
    // takeUntil prevents memory leak on component destroy
    this.checkoutForm.valueChanges.pipe(
      takeUntil(this.destroy$)
    ).subscribe(values => {
      const { cardNumber, cardExpiry, cardCvv, ...safeValues } = values;
      // Never persist card numbers to localStorage
      sessionStorage.setItem('checkout_draft', JSON.stringify(safeValues));
    });

    // Restore draft if it exists
    const draft = sessionStorage.getItem('checkout_draft');
    if (draft) {
      this.checkoutForm.patchValue(JSON.parse(draft), { emitEvent: false });
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();  // unsubscribes all takeUntil(this.destroy$) streams
    this.destroy$.complete();
  }

  isInvalid(field: string): boolean {
    const c = this.checkoutForm.get(field);
    return !!(c?.invalid && c?.touched);
  }

  nextStep(): void {
    if (this.currentStep === 1) {
      const shippingFields = ['firstName', 'lastName', 'email', 'address', 'city', 'zip'];
      const allValid = shippingFields.every(f => this.checkoutForm.get(f)?.valid);
      if (!allValid) {
        shippingFields.forEach(f => this.checkoutForm.get(f)?.markAsTouched());
        return;
      }
    }
    this.currentStep++;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  prevStep(): void {
    this.currentStep--;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  onSubmit(): void {
    if (this.checkoutForm.invalid) {
      this.checkoutForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMsg = '';

    const cart = this.cartService['cartSubject'].value;
    const shipping = this.checkoutForm.value;

    this.orderService.placeOrder(cart, shipping).subscribe({
      next: () => {
        this.cartService.clearCart();
        sessionStorage.removeItem('checkout_draft');
        this.router.navigate(['/orders/summary']);
      },
      error: (err: Error) => {
        this.errorMsg = err.message || 'Failed to place order. Please try again.';
        this.isSubmitting = false;
      },
      complete: () => {
        this.isSubmitting = false;
      }
    });
  }
}
