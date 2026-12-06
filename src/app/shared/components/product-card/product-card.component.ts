import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Product } from '../../../core/models';

@Component({
  selector: 'app-product-card',
  templateUrl: './product-card.component.html',
  styleUrls: ['./product-card.component.scss']
})
export class ProductCardComponent {
  @Input() product!: Product;
  @Input() indexLabel = '';
  @Output() addToCart = new EventEmitter<Product>();

  get primaryImage(): string {
    return this.product.images?.[0]?.image_url || 'assets/demo/prod-01.svg';
  }

  get secondaryImage(): string | null {
    return this.product.images?.[1]?.image_url ?? null;
  }

  get hasDiscount(): boolean {
    return (
      this.product.discount_price_paise !== null &&
      this.product.discount_price_paise < this.product.price_paise
    );
  }

  get discountPercent(): number {
    if (!this.hasDiscount || this.product.discount_price_paise === null) {
      return 0;
    }
    return Math.round(
      ((this.product.price_paise - this.product.discount_price_paise) /
        this.product.price_paise) *
        100
    );
  }

  onAdd(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.addToCart.emit(this.product);
  }
}
