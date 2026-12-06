import { Injectable } from '@angular/core';
import { AdminDashboardMetrics } from '../models';
import { SupabaseService } from './supabase.service';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  constructor(private readonly supabase: SupabaseService) {}

  async getDashboardMetrics(): Promise<AdminDashboardMetrics> {
    if (!this.supabase.isConfigured) {
      return {
        totalOrders: 0,
        totalRevenuePaise: 0,
        totalProducts: 0,
        lowStockProductsCount: 0,
        pendingOrdersCount: 0,
        completedOrdersCount: 0,
        lowStockProducts: [],
        recentOrders: [],
        recentCustomers: [],
        statusBreakdown: []
      };
    }

    const [ordersRes, productsRes, customersRes] = await Promise.all([
      this.supabase.client
        .from('orders')
        .select('id, order_number, customer_name, total_paise, order_status, created_at')
        .order('created_at', { ascending: false }),
      this.supabase.client
        .from('products')
        .select('id, name, sku, stock_quantity, status')
        .order('stock_quantity', { ascending: true }),
      this.supabase.client
        .from('profiles')
        .select('id, full_name, email, created_at')
        .order('created_at', { ascending: false })
        .limit(6)
    ]);

    if (ordersRes.error) {
      throw new Error(`Unable to load dashboard metrics: ${ordersRes.error.message}`);
    }

    const orders = (ordersRes.data ?? []) as AdminDashboardMetrics['recentOrders'];
    const products = (productsRes.data ?? []) as Array<{
      id: string;
      name: string;
      sku: string;
      stock_quantity: number;
      status: string;
    }>;
    const recentCustomers = (customersRes.data ?? []) as AdminDashboardMetrics['recentCustomers'];

    const nonCancelled = orders.filter((o) => o.order_status !== 'Cancelled');
    const totalRevenuePaise = nonCancelled.reduce((sum, o) => sum + o.total_paise, 0);
    const pendingOrdersCount = orders.filter((o) =>
      ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Out for Delivery'].includes(o.order_status)
    ).length;
    const completedOrdersCount = orders.filter((o) => o.order_status === 'Delivered').length;

    const lowStockProducts = products.filter(
      (p) => p.status !== 'archived' && p.stock_quantity <= 5
    );

    const statusCounts = new Map<string, number>();
    for (const o of orders) {
      statusCounts.set(o.order_status, (statusCounts.get(o.order_status) ?? 0) + 1);
    }

    return {
      totalOrders: orders.length,
      totalRevenuePaise,
      totalProducts: products.length,
      lowStockProductsCount: lowStockProducts.length,
      pendingOrdersCount,
      completedOrdersCount,
      lowStockProducts: lowStockProducts.slice(0, 6),
      recentOrders: orders.slice(0, 8),
      recentCustomers,
      statusBreakdown: Array.from(statusCounts.entries()).map(([status, count]) => ({
        status,
        count
      }))
    };
  }
}
