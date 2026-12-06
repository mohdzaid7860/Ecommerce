export interface RegionalShippingRate {
  state: string;
  charge_paise: number;
}

export interface ShippingSettings {
  id: number;
  default_charge_paise: number;
  free_shipping_enabled: boolean;
  free_shipping_threshold_paise: number;
  regional_rates: RegionalShippingRate[];
  estimated_delivery_message: string;
  updated_at?: string;
}

export interface SocialLinks {
  instagram?: string;
  behance?: string;
  dribbble?: string;
  youtube?: string;
}

export interface PortfolioItem {
  title: string;
  discipline: string;
  year: string;
  image_url: string;
}

export interface StoreSettings {
  id: number;
  store_name: string;
  tagline: string;
  logo_url: string | null;
  favicon_url: string | null;
  primary_color: string;
  secondary_color: string;
  contact_email: string;
  contact_phone: string;
  store_address: string;
  social_links: SocialLinks;
  footer_content: string;
  currency: string;
  announcement_enabled: boolean;
  announcement_text: string;
  cod_enabled: boolean;
  manual_payment_enabled: boolean;
  manual_payment_instructions: string;
  portfolio_items: PortfolioItem[];
  updated_at?: string;
}

export interface AdminDashboardMetrics {
  totalOrders: number;
  totalRevenuePaise: number;
  totalProducts: number;
  lowStockProductsCount: number;
  pendingOrdersCount: number;
  completedOrdersCount: number;
  lowStockProducts: Array<{ id: string; name: string; sku: string; stock_quantity: number }>;
  recentOrders: Array<{
    id: string;
    order_number: string;
    customer_name: string;
    total_paise: number;
    order_status: string;
    created_at: string;
  }>;
  recentCustomers: Array<{
    id: string;
    full_name: string;
    email: string;
    created_at: string;
  }>;
  statusBreakdown: Array<{ status: string; count: number }>;
}
