import { Injectable } from '@angular/core';
import { BehaviorSubject, map } from 'rxjs';
import { CartItem, Product } from '../models';

const CART_STORAGE_KEY = 'atelier_studio_cart_v1';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly itemsSubject = new BehaviorSubject<CartItem[]>(this.readFromStorage());

  readonly items$ = this.itemsSubject.asObservable();
  readonly itemCount$ = this.items$.pipe(
    map((items) => items.reduce((sum, item) => sum + item.quantity, 0))
  );
  readonly subtotalPaise$ = this.items$.pipe(
    map((items) => items.reduce((sum, item) => sum + item.unitPricePaise * item.quantity, 0))
  );

  get items(): CartItem[] {
    return this.itemsSubject.value;
  }

  get subtotalPaise(): number {
    return this.items.reduce((sum, item) => sum + item.unitPricePaise * item.quantity, 0);
  }

  get totalQuantity(): number {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  addProduct(product: Product, quantity = 1): void {
    if (product.status !== 'published') {
      throw new Error('This product is currently unavailable.');
    }
    if (product.stock_quantity <= 0) {
      throw new Error('This edition is currently out of stock.');
    }

    const safeQty = Math.max(1, Math.floor(quantity));
    const current = [...this.itemsSubject.value];
    const existingIdx = current.findIndex((i) => i.productId === product.id);
    const primaryImage =
      product.images?.[0]?.image_url ?? 'assets/demo/prod-01.svg';
    const unitPricePaise = product.discount_price_paise ?? product.price_paise;

    if (existingIdx >= 0) {
      const existing = current[existingIdx];
      const nextQty = existing.quantity + safeQty;
      if (nextQty > product.stock_quantity) {
        throw new Error(`Only ${product.stock_quantity} unit(s) available in stock.`);
      }
      current[existingIdx] = {
        ...existing,
        unitPricePaise,
        regularPricePaise: product.price_paise,
        maxStock: product.stock_quantity,
        imageUrl: primaryImage,
        quantity: nextQty
      };
    } else {
      if (safeQty > product.stock_quantity) {
        throw new Error(`Only ${product.stock_quantity} unit(s) available in stock.`);
      }
      current.push({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        sku: product.sku,
        imageUrl: primaryImage,
        unitPricePaise,
        regularPricePaise: product.price_paise,
        maxStock: product.stock_quantity,
        quantity: safeQty
      });
    }

    this.commit(current);
  }

  updateQuantity(productId: string, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(productId);
      return;
    }

    const current = [...this.itemsSubject.value];
    const idx = current.findIndex((i) => i.productId === productId);
    if (idx < 0) {
      return;
    }

    const item = current[idx];
    if (quantity > item.maxStock) {
      throw new Error(`Only ${item.maxStock} unit(s) available for ${item.name}.`);
    }

    current[idx] = { ...item, quantity: Math.floor(quantity) };
    this.commit(current);
  }

  removeItem(productId: string): void {
    this.commit(this.itemsSubject.value.filter((i) => i.productId !== productId));
  }

  clear(): void {
    this.commit([]);
  }

  private commit(items: CartItem[]): void {
    this.itemsSubject.next(items);
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors in restricted browsing contexts
    }
  }

  private readFromStorage(): CartItem[] {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
    } catch {
      return [];
    }
  }
}
