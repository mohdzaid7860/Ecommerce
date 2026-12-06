export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'cod' | 'manual_confirmation' | 'online_pending_gateway';

export type PaymentStatus = 'Unpaid' | 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export const ORDER_STATUS_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered'
];

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  product_sku: string;
  product_image_url: string | null;
  unit_price_paise: number;
  quantity: number;
  line_total_paise: number;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  idempotency_key?: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address_line1: string;
  shipping_address_line2: string | null;
  shipping_city: string;
  shipping_state: string;
  shipping_postal_code: string;
  shipping_country: string;
  subtotal_paise: number;
  shipping_charge_paise: number;
  total_paise: number;
  currency: string;
  order_status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  transaction_reference: string | null;
  payment_amount_paise: number;
  payment_confirmed_at: string | null;
  tracking_number: string | null;
  courier_name: string | null;
  admin_notes: string | null;
  customer_notes: string | null;
  cancelled_reason: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface CheckoutPayload {
  items: Array<{ product_id: string; quantity: number }>;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address_line1: string;
  shipping_address_line2?: string | null;
  shipping_city: string;
  shipping_state: string;
  shipping_postal_code: string;
  shipping_country?: string;
  payment_method: 'cod' | 'manual_confirmation';
  customer_notes?: string | null;
  idempotency_key: string;
}

export interface AdminOrderUpdatePayload {
  order_status: OrderStatus;
  payment_status?: PaymentStatus;
  tracking_number?: string | null;
  courier_name?: string | null;
  admin_notes?: string | null;
  cancelled_reason?: string | null;
  transaction_reference?: string | null;
}
