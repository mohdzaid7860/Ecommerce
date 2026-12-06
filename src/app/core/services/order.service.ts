import { Injectable } from '@angular/core';
import { AdminOrderUpdatePayload, Order, OrderStatus } from '../models';
import { SupabaseService } from './supabase.service';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  constructor(private readonly supabase: SupabaseService) {}

  async getMyOrders(userId: string): Promise<Order[]> {
    if (!this.supabase.isConfigured) {
      return [];
    }

    const { data, error } = await this.supabase.client
      .from('orders')
      .select('*, items:order_items(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Unable to load your orders: ${error.message}`);
    }
    return (data ?? []) as Order[];
  }

  async getOrderById(orderId: string): Promise<Order | null> {
    if (!this.supabase.isConfigured) {
      return null;
    }

    const { data, error } = await this.supabase.client
      .from('orders')
      .select('*, items:order_items(*)')
      .eq('id', orderId)
      .maybeSingle();

    if (error) {
      throw new Error(`Unable to load order details: ${error.message}`);
    }
    return (data as Order) ?? null;
  }

  async getAllOrdersAdmin(filter?: {
    status?: OrderStatus | 'ALL';
    search?: string;
  }): Promise<Order[]> {
    if (!this.supabase.isConfigured) {
      return [];
    }

    let query = this.supabase.client
      .from('orders')
      .select('*, items:order_items(*)')
      .order('created_at', { ascending: false });

    if (filter?.status && filter.status !== 'ALL') {
      query = query.eq('order_status', filter.status);
    }

    if (filter?.search && filter.search.trim().length > 0) {
      const term = filter.search.trim();
      query = query.or(
        `order_number.ilike.%${term}%,customer_name.ilike.%${term}%,customer_email.ilike.%${term}%`
      );
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Unable to load orders: ${error.message}`);
    }
    return (data ?? []) as Order[];
  }

  async updateOrderAdmin(orderId: string, payload: AdminOrderUpdatePayload): Promise<Order> {
    const { data, error } = await this.supabase.client.rpc('admin_update_order', {
      p_order_id: orderId,
      p_order_status: payload.order_status,
      p_payment_status: payload.payment_status ?? null,
      p_tracking_number: payload.tracking_number ?? null,
      p_courier_name: payload.courier_name ?? null,
      p_admin_notes: payload.admin_notes ?? null,
      p_cancelled_reason: payload.cancelled_reason ?? null,
      p_transaction_reference: payload.transaction_reference ?? null
    });

    if (error) {
      throw new Error(`Failed to update order: ${error.message}`);
    }

    const updated = await this.getOrderById((data as Order).id);
    return updated ?? (data as Order);
  }
}
