// ============================================================
// src/app/core/services/product.service.ts
//
// WHY RxJS operators?
//   - map()         — transform API response to our model without side effects
//   - catchError()  — centralise error handling per call
//   - shareReplay() — cache the last emission; 2nd subscriber gets cached data,
//                     no extra HTTP request (great for category list)
//   - combineLatest — merge search term + category filter into ONE stream
//
// REAL-WORLD TIP: Never subscribe inside a service. Return the Observable and
// let the component (or async pipe) decide when to subscribe/unsubscribe.
// ============================================================

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, combineLatest, throwError } from 'rxjs';
import { map, catchError, shareReplay, switchMap, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Product } from '../models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ProductService {

  // ─── Filter State ────────────────────────────────────────────────────────────

  // BehaviorSubjects track current filter values so components can react
  private searchTermSubject    = new BehaviorSubject<string>('');
  private selectedCategorySubject = new BehaviorSubject<string>('');
  private sortBySubject        = new BehaviorSubject<string>('default');

  // Exposed as Observables for components that only need to READ
  searchTerm$       = this.searchTermSubject.asObservable();
  selectedCategory$ = this.selectedCategorySubject.asObservable();
  sortBy$           = this.sortBySubject.asObservable();

  // ─── Cached Data ─────────────────────────────────────────────────────────────

  // shareReplay(1) caches categories — the API is called only ONCE across all
  // components that need it, even if they subscribe at different times
  categories$: Observable<string[]> = this.http
    .get<string[]>(`${environment.apiUrl}/products/categories`)
    .pipe(
      shareReplay(1),
      catchError(err => {
        console.error('Failed to load categories:', err);
        return throwError(() => err);
      })
    );

  // ─── Filtered + Sorted Products Stream ───────────────────────────────────────

  // combineLatest fires when ANY of the three subjects emit a new value.
  // switchMap cancels the previous HTTP call if filters change quickly.
  filteredProducts$: Observable<Product[]> = combineLatest([
    this.searchTermSubject.pipe(debounceTime(300), distinctUntilChanged()),
    this.selectedCategorySubject,
    this.sortBySubject
  ]).pipe(
    switchMap(([term, category, sort]) => {
      // Choose endpoint based on category filter
      const url = category
        ? `${environment.apiUrl}/products/category/${category}`
        : `${environment.apiUrl}/products`;

      return this.http.get<Product[]>(url).pipe(
        map(products => this.applySearchAndSort(products, term, sort)),
        catchError(err => {
          console.error('Failed to load products:', err);
          return throwError(() => err);
        })
      );
    })
  );

  constructor(private http: HttpClient) {}

  // ─── Public Methods ───────────────────────────────────────────────────────────

  getProductById(id: number): Observable<Product> {
    return this.http.get<Product>(`${environment.apiUrl}/products/${id}`).pipe(
      catchError(err => {
        console.error(`Failed to load product ${id}:`, err);
        return throwError(() => err);
      })
    );
  }

  getAllProducts(limit?: number): Observable<Product[]> {
    let params = new HttpParams();
    if (limit) params = params.set('limit', limit.toString());

    return this.http.get<Product[]>(`${environment.apiUrl}/products`, { params }).pipe(
      catchError(err => throwError(() => err))
    );
  }

  // Filter setters — components call these, the stream auto-updates
  setSearchTerm(term: string): void {
    this.searchTermSubject.next(term);
  }

  setCategory(category: string): void {
    this.selectedCategorySubject.next(category);
  }

  setSortBy(sort: string): void {
    this.sortBySubject.next(sort);
  }

  resetFilters(): void {
    this.searchTermSubject.next('');
    this.selectedCategorySubject.next('');
    this.sortBySubject.next('default');
  }

  // ─── Private Helpers ──────────────────────────────────────────────────────────

  private applySearchAndSort(products: Product[], term: string, sort: string): Product[] {
    // 1. Search filter
    let result = term
      ? products.filter(p =>
          p.title.toLowerCase().includes(term.toLowerCase()) ||
          p.description.toLowerCase().includes(term.toLowerCase())
        )
      : products;

    // 2. Sort
    switch (sort) {
      case 'price-asc':
        result = [...result].sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        result = [...result].sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        result = [...result].sort((a, b) => b.rating.rate - a.rating.rate);
        break;
      case 'name':
        result = [...result].sort((a, b) => a.title.localeCompare(b.title));
        break;
    }

    return result;
  }
}
