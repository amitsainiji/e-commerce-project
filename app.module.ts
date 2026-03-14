// ============================================================
// src/app/app.module.ts
//
// WHY this structure?
//   AppModule is the ROOT. It must:
//     1. Import BrowserModule (once — only in root)
//     2. Import CoreModule (services, interceptors — once)
//     3. Import AppRoutingModule
//     4. Declare only AppComponent + shell components
//
//   Feature modules (Auth, Products, Cart) are NOT imported here.
//   They are lazy-loaded via the router. This keeps AppModule small.
// ============================================================

import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { CoreModule } from './core/core.module';
import { SharedModule } from './shared/shared.module';

// Interceptors
import { AuthInterceptor } from './core/interceptors/auth.interceptor';
import { LoadingInterceptor } from './core/interceptors/loading.interceptor';

@NgModule({
  declarations: [AppComponent],
  imports: [
    BrowserModule,
    HttpClientModule,     // makes HttpClient available for injection everywhere
    CoreModule,           // singleton services, guards
    SharedModule,         // header, footer, spinner in AppComponent template
    AppRoutingModule      // routing configuration
  ],
  providers: [
    // Interceptors MUST be provided in AppModule (not lazy modules)
    // Multi: true = stack multiple interceptors; they run in order: Auth → Loading
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor,  multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: LoadingInterceptor, multi: true }
  ],
  bootstrap: [AppComponent]
})
export class AppModule {}


// ============================================================
// src/app/core/core.module.ts
//
// WHY CoreModule with forRoot() guard?
//   CoreModule should be imported ONLY ONCE (in AppModule).
//   If a lazy-loaded module accidentally imports CoreModule, services
//   would be re-instantiated — breaking singleton BehaviorSubjects.
//   The guard in constructor throws an error immediately if this happens.
// ============================================================

import { NgModule, Optional, SkipSelf } from '@angular/core';
import { CommonModule } from '@angular/common';

@NgModule({
  imports: [CommonModule],
  // Services are providedIn: 'root' — no need to list them here
  // Interceptors are provided in AppModule's providers array
})
export class CoreModule {
  constructor(@Optional() @SkipSelf() parentModule: CoreModule) {
    if (parentModule) {
      throw new Error('CoreModule is already loaded. Import it ONLY in AppModule.');
    }
  }
}


// ============================================================
// src/app/shared/shared.module.ts
//
// WHY SharedModule?
//   Components, pipes, and directives that are used in MULTIPLE feature modules.
//   Import SharedModule in each feature module that needs these.
//   Exports everything it declares so importers get access.
//
//   NEVER put services in SharedModule — services go in CoreModule or providedIn:'root'
// ============================================================

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

// Components
// (import from their respective files — shown inline here for brevity)
import { HeaderComponent } from './components/header/header.component';
import { FooterComponent } from './components/footer/footer.component';
import { SpinnerComponent } from './components/spinner/spinner.component';
import { ProductCardComponent } from './components/product-card/product-card.component';
import { StarRatingComponent } from './components/star-rating/star-rating.component';

// Pipes
import { TruncatePipe } from './pipes/pipes';
import { CurrencyFormatPipe } from './pipes/pipes';
import { StarRatingPipe } from './pipes/pipes';

// Directives
import { HighlightDirective } from './directives/directives';
import { LazyImgDirective } from './directives/directives';
import { ClickOutsideDirective } from './directives/directives';

const SHARED_COMPONENTS = [
  HeaderComponent, FooterComponent, SpinnerComponent,
  ProductCardComponent, StarRatingComponent
];

const SHARED_PIPES = [TruncatePipe, CurrencyFormatPipe, StarRatingPipe];

const SHARED_DIRECTIVES = [HighlightDirective, LazyImgDirective, ClickOutsideDirective];

@NgModule({
  declarations: [...SHARED_COMPONENTS, ...SHARED_PIPES, ...SHARED_DIRECTIVES],
  imports: [CommonModule, RouterModule, ReactiveFormsModule, FormsModule],
  // Everything declared must be exported so feature modules can use them
  exports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    FormsModule,
    ...SHARED_COMPONENTS,
    ...SHARED_PIPES,
    ...SHARED_DIRECTIVES
  ]
})
export class SharedModule {}
