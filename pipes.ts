// ============================================================
// src/app/shared/pipes/truncate.pipe.ts
//
// WHY a custom pipe?
//   Product titles from the API can be 60+ characters.
//   Truncating in the template with complex *ngIf logic is messy.
//   A pipe is reusable, testable, and declarative:
//     {{ product.title | truncate:30 }}
// ============================================================

import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'truncate' })
export class TruncatePipe implements PipeTransform {
  transform(value: string, limit = 40, ellipsis = '...'): string {
    if (!value) return '';
    if (value.length <= limit) return value;
    return value.substring(0, limit).trimEnd() + ellipsis;
  }
}


// ============================================================
// src/app/shared/pipes/currency-format.pipe.ts
//
// Formats a number as USD currency consistently across the app.
// Usage: {{ product.price | currencyFormat }}  →  "$12.99"
//        {{ product.price | currencyFormat:'EUR' }}  →  "€12.99"
// ============================================================

import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'currencyFormat' })
export class CurrencyFormatPipe implements PipeTransform {
  transform(value: number, currency = 'USD', locale = 'en-US'): string {
    if (value == null) return '';
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2
    }).format(value);
  }
}


// ============================================================
// src/app/shared/pipes/star-rating.pipe.ts
//
// Converts a numeric rating (4.2) to star symbols ("★★★★☆")
// Usage: {{ product.rating.rate | starRating }}
// ============================================================

import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'starRating' })
export class StarRatingPipe implements PipeTransform {
  transform(value: number, max = 5): string {
    const filled = Math.round(value);
    const empty  = max - filled;
    return '★'.repeat(filled) + '☆'.repeat(empty);
  }
}
