// ============================================================
// src/app/shared/directives/highlight.directive.ts
//
// WHY a custom directive?
//   Directives add behaviour to DOM elements without creating a new component.
//   Great for things that are "style/behaviour only" — hover states, tooltips,
//   auto-focus, click-outside detection, etc.
//
// Usage: <div appHighlight="#f0f4ff">Hover me</div>
// ============================================================

import {
  Directive,
  ElementRef,
  HostListener,
  Input,
  Renderer2,
  OnInit
} from '@angular/core';

@Directive({ selector: '[appHighlight]' })
export class HighlightDirective implements OnInit {

  @Input('appHighlight') highlightColor = '#f8f9fa'; // colour when hovered
  @Input() defaultColor = 'transparent';              // colour at rest

  constructor(private el: ElementRef, private renderer: Renderer2) {}

  ngOnInit(): void {
    // Renderer2 instead of direct DOM manipulation — works with SSR (Angular Universal)
    this.renderer.setStyle(this.el.nativeElement, 'transition', 'background-color 0.2s ease');
    this.setBackground(this.defaultColor);
  }

  @HostListener('mouseenter') onMouseEnter(): void {
    this.setBackground(this.highlightColor);
  }

  @HostListener('mouseleave') onMouseLeave(): void {
    this.setBackground(this.defaultColor);
  }

  private setBackground(color: string): void {
    this.renderer.setStyle(this.el.nativeElement, 'background-color', color);
  }
}


// ============================================================
// src/app/shared/directives/lazy-img.directive.ts
//
// WHY? FakeStore API loads 20 images. Lazy loading means we only
// request images when they enter the viewport — faster initial load.
//
// Usage: <img appLazyImg [src]="product.image" alt="...">
// ============================================================

import { Directive, ElementRef, Input, OnInit } from '@angular/core';

@Directive({ selector: 'img[appLazyImg]' })
export class LazyImgDirective implements OnInit {
  @Input() src = '';

  constructor(private el: ElementRef<HTMLImageElement>) {}

  ngOnInit(): void {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          this.el.nativeElement.src = this.src;
          observer.disconnect(); // stop observing once loaded
        }
      },
      { rootMargin: '100px' } // load 100px before entering viewport
    );

    observer.observe(this.el.nativeElement);
  }
}


// ============================================================
// src/app/shared/directives/click-outside.directive.ts
//
// Emits an event when a click occurs OUTSIDE the element.
// Useful for closing dropdowns, modals, etc.
//
// Usage: <div appClickOutside (clickedOutside)="closeDropdown()">
// ============================================================

import { Directive, ElementRef, EventEmitter, HostListener, Output } from '@angular/core';

@Directive({ selector: '[appClickOutside]' })
export class ClickOutsideDirective {
  @Output() clickedOutside = new EventEmitter<void>();

  constructor(private el: ElementRef) {}

  @HostListener('document:click', ['$event.target'])
  onClick(target: HTMLElement): void {
    if (!this.el.nativeElement.contains(target)) {
      this.clickedOutside.emit();
    }
  }
}
