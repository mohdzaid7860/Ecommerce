import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-product-skeleton',
  template: `
    <div class="row g-4">
      <div class="col-12 col-sm-6 col-lg-4" *ngFor="let item of items">
        <div class="editorial-card p-3">
          <div class="skeleton-box mb-3" style="aspect-ratio: 4/5"></div>
          <div class="skeleton-box mb-2" style="height: 14px; width: 45%"></div>
          <div class="skeleton-box mb-2" style="height: 22px; width: 80%"></div>
          <div class="skeleton-box" style="height: 18px; width: 35%"></div>
        </div>
      </div>
    </div>
  `
})
export class ProductSkeletonComponent {
  @Input() count = 6;

  get items(): number[] {
    return Array.from({ length: this.count }, (_, i) => i);
  }
}
