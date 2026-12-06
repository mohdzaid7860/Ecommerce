import { Injectable } from '@angular/core';
import { CartItem, CheckoutPayload, Order, Product } from '../models';
import { SupabaseService } from './supabase.service';

export interface StockValidationResult {
  valid: boolean;
  issues: string[];
  refreshedItems: CartItem[];
}

@Injectable({
  providedIn: 'root'
})
export class CheckoutService {
  constructor(private readonly supabase: SupabaseService) {}

  generateIdempotencyKey(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
  }

  async validateCartStock(items: CartItem[]): Promise<StockValidationResult> {
    if (!this.supabase.isConfigured) {
      return { valid: false, issues: ['Backend database is not configured yet.'], refreshedItems: items };
    }
    if (items.length === 0) {
      return { valid: false, issues: ['Your cart is empty.'], refreshedItems: [] };
    }

    const ids = items.map((i) => i.productId);
    const { data, error } = await this.supabase.client
      .from('products')
      .select('id, name, status, stock_quantity, price_paise, discount_price_paise')
      .in('id', ids);

    if (error) {
      throw new Error(`Failed to verify live stock: ${error.message}`);
    }

    const productMap = new Map<string, Partial<Product>>();
    for (const row of (data ?? []) as Partial<Product>[]) {
      if (row.id) {
        productMap.set(row.id, row);
      }
    }

    const issues: string[] = [];
    const refreshedItems: CartItem[] = [];

    for (const item of items) {
      const live = productMap.get(item.productId);
      if (!live || live.status !== 'published') {
        issues.push(`"${item.name}" is no longer available.`);
        continue;
      }
      const stock = live.stock_quantity ?? 0;
      if (stock <= 0) {
        issues.push(`"${item.name}" is currently out of stock.`);
        continue;
      }
      if (item.quantity > stock) {
        issues.push(`Only ${stock} unit(s) remaining for "${item.name}".`);
      }

      const unitPricePaise = live.discount_price_paise ?? live.price_paise ?? item.unitPricePaise;
      refreshedItems.push({
        ...item,
        unitPricePaise,
        regularPricePaise: live.price_paise ?? item.regularPricePaise,
        maxStock: stock
      });
    }

    return {
      valid: issues.length === 0,
      issues,
      refreshedItems
    };
  }

  async placeOrder(payload: CheckoutPayload): Promise<Order> {
    // Primary secure backend path: atomic PostgreSQL RPC (`create_verified_order`)
    // Optionally try Edge Function `place-order` first if deployed, falling back cleanly to RPC.
    const { data, error } = await this.supabase.client.rpc('create_verified_order', {
      p_items: payload.items,
      p_customer_name: payload.customer_name,
      p_customer_email: payload.customer_email,
      p_customer_phone: payload.customer_phone,
      p_shipping_address_line1: payload.shipping_address_line1,
      p_shipping_address_line2: payload.shipping_address_line2 ?? null,
      p_shipping_city: payload.shipping_city,
      p_shipping_state: payload.shipping_state,
      p_shipping_postal_code: payload.shipping_postal_code,
      p_shipping_country: payload.shipping_country ?? 'India',
      p_payment_method: payload.payment_method,
      p_customer_notes: payload.customer_notes ?? null,
      p_idempotency_key: payload.idempotency_key
    });

    if (error) {
      throw new Error(error.message);
    }

    return data as Order;
  }
}
