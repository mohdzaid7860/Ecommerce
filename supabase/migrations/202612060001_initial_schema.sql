-- ============================================================================
-- Migration 0001: Initial Normalized E-Commerce Schema (INR / Paise Precision)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Generic updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text NOT NULL,
  phone text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_profiles_email ON public.profiles(email);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. user_roles
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('customer', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);

-- 3. product_categories
CREATE TABLE public.product_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  image_url text,
  storage_path text,
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_product_categories_active_order
  ON public.product_categories(is_active, display_order);

CREATE TRIGGER trg_product_categories_updated_at
  BEFORE UPDATE ON public.product_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. products (all monetary values stored in integer paise: 1 INR = 100 paise)
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES public.product_categories(id) ON DELETE RESTRICT,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  sku text NOT NULL UNIQUE,
  short_description text,
  description text NOT NULL DEFAULT '',
  price_paise integer NOT NULL CHECK (price_paise >= 0),
  discount_price_paise integer CHECK (
    discount_price_paise IS NULL OR
    (discount_price_paise >= 0 AND discount_price_paise <= price_paise)
  ),
  stock_quantity integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  is_featured boolean NOT NULL DEFAULT false,
  is_new_arrival boolean NOT NULL DEFAULT false,
  dimensions text,
  edition_info text,
  meta_title text,
  meta_description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_products_status ON public.products(status);
CREATE INDEX idx_products_category_id ON public.products(category_id);
CREATE INDEX idx_products_featured ON public.products(is_featured) WHERE status = 'published';
CREATE INDEX idx_products_slug ON public.products(slug);

CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. product_images
CREATE TABLE public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  storage_path text,
  alt_text text,
  display_order integer NOT NULL DEFAULT 0,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_product_images_product_order
  ON public.product_images(product_id, display_order);

-- 6. addresses
CREATE TABLE public.addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Home',
  full_name text NOT NULL,
  phone text NOT NULL,
  address_line1 text NOT NULL,
  address_line2 text,
  city text NOT NULL,
  state text NOT NULL,
  postal_code text NOT NULL,
  country text NOT NULL DEFAULT 'India',
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_addresses_user_id ON public.addresses(user_id);

CREATE TRIGGER trg_addresses_updated_at
  BEFORE UPDATE ON public.addresses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. orders
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  idempotency_key text UNIQUE,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text NOT NULL,
  shipping_address_line1 text NOT NULL,
  shipping_address_line2 text,
  shipping_city text NOT NULL,
  shipping_state text NOT NULL,
  shipping_postal_code text NOT NULL,
  shipping_country text NOT NULL DEFAULT 'India',
  subtotal_paise integer NOT NULL CHECK (subtotal_paise >= 0),
  shipping_charge_paise integer NOT NULL CHECK (shipping_charge_paise >= 0),
  total_paise integer NOT NULL CHECK (total_paise >= 0),
  currency text NOT NULL DEFAULT 'INR',
  order_status text NOT NULL DEFAULT 'Pending' CHECK (
    order_status IN (
      'Pending',
      'Confirmed',
      'Processing',
      'Shipped',
      'Out for Delivery',
      'Delivered',
      'Cancelled'
    )
  ),
  payment_method text NOT NULL CHECK (
    payment_method IN ('cod', 'manual_confirmation', 'online_pending_gateway')
  ),
  payment_status text NOT NULL DEFAULT 'Unpaid' CHECK (
    payment_status IN ('Unpaid', 'Pending', 'Paid', 'Failed', 'Refunded')
  ),
  transaction_reference text,
  payment_amount_paise integer NOT NULL CHECK (payment_amount_paise >= 0),
  payment_confirmed_at timestamptz,
  tracking_number text,
  courier_name text,
  admin_notes text,
  customer_notes text,
  cancelled_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_orders_user_id_created ON public.orders(user_id, created_at DESC);
CREATE INDEX idx_orders_status ON public.orders(order_status);
CREATE INDEX idx_orders_created_at ON public.orders(created_at DESC);

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. order_items
CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  product_sku text NOT NULL,
  product_image_url text,
  unit_price_paise integer NOT NULL CHECK (unit_price_paise >= 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  line_total_paise integer NOT NULL CHECK (line_total_paise >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX idx_order_items_product_id ON public.order_items(product_id);

-- 9. reviews
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  author_name text NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title text,
  comment text NOT NULL,
  is_verified_purchase boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, user_id)
);

CREATE INDEX idx_reviews_product_status ON public.reviews(product_id, status);
CREATE INDEX idx_reviews_status ON public.reviews(status);

CREATE TRIGGER trg_reviews_updated_at
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. shipping_settings (singleton configuration row)
CREATE TABLE public.shipping_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  default_charge_paise integer NOT NULL DEFAULT 15000 CHECK (default_charge_paise >= 0),
  free_shipping_enabled boolean NOT NULL DEFAULT true,
  free_shipping_threshold_paise integer NOT NULL DEFAULT 250000 CHECK (free_shipping_threshold_paise >= 0),
  regional_rates jsonb NOT NULL DEFAULT '[]'::jsonb,
  estimated_delivery_message text NOT NULL DEFAULT 'Dispatched within 2-4 business days. Estimated delivery in 4-7 business days across India.',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_shipping_settings_updated_at
  BEFORE UPDATE ON public.shipping_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.shipping_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 11. store_settings (singleton configuration row)
CREATE TABLE public.store_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name text NOT NULL DEFAULT 'ATELIER STUDIO [PLACEHOLDER]',
  tagline text NOT NULL DEFAULT 'Graphic Design & Motion Editions',
  logo_url text,
  favicon_url text,
  primary_color text NOT NULL DEFAULT '#111113',
  secondary_color text NOT NULL DEFAULT '#d4572a',
  contact_email text NOT NULL DEFAULT 'studio@example.com',
  contact_phone text NOT NULL DEFAULT '+91 00000 00000',
  store_address text NOT NULL DEFAULT 'Studio Address Placeholder, Mumbai, India',
  social_links jsonb NOT NULL DEFAULT '{"instagram":"","behance":"","dribbble":"","youtube":""}'::jsonb,
  footer_content text NOT NULL DEFAULT 'Independent graphic design & animation editions studio. Placeholder brand content configurable in Admin Settings.',
  currency text NOT NULL DEFAULT 'INR',
  announcement_enabled boolean NOT NULL DEFAULT true,
  announcement_text text NOT NULL DEFAULT 'Limited-edition archival prints & tactile studio objects — Complimentary shipping over ₹2,500',
  cod_enabled boolean NOT NULL DEFAULT true,
  manual_payment_enabled boolean NOT NULL DEFAULT true,
  manual_payment_instructions text NOT NULL DEFAULT 'Your order will be reviewed and confirmed by our studio before dispatch.',
  portfolio_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_store_settings_updated_at
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.store_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 12. Supporting inquiry tables (required for functional contact form & newsletter)
CREATE TABLE public.newsletter_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  subject text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);
