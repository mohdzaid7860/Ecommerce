-- ============================================================================
-- Migration 0004: Atomic Order Creation, Shipping Calculation, Reviews & Admin RPCs
-- ============================================================================

-- 1. Server-side shipping calculation (authoritative, INR paise)
CREATE OR REPLACE FUNCTION public.calculate_shipping_charge(
  p_subtotal_paise integer,
  p_state text DEFAULT ''
)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings public.shipping_settings%ROWTYPE;
  v_regional jsonb;
  v_charge integer;
BEGIN
  SELECT * INTO v_settings FROM public.shipping_settings WHERE id = 1;
  IF NOT FOUND THEN
    RETURN 15000;
  END IF;

  IF v_settings.free_shipping_enabled AND p_subtotal_paise >= v_settings.free_shipping_threshold_paise THEN
    RETURN 0;
  END IF;

  v_charge := v_settings.default_charge_paise;

  IF p_state IS NOT NULL AND length(trim(p_state)) > 0 THEN
    FOR v_regional IN SELECT * FROM jsonb_array_elements(COALESCE(v_settings.regional_rates, '[]'::jsonb))
    LOOP
      IF lower(trim(COALESCE(v_regional ->> 'state', ''))) = lower(trim(p_state)) THEN
        v_charge := COALESCE((v_regional ->> 'charge_paise')::integer, v_charge);
        EXIT;
      END IF;
    END LOOP;
  END IF;

  RETURN GREATEST(0, v_charge);
END;
$$;

GRANT EXECUTE ON FUNCTION public.calculate_shipping_charge(integer, text) TO anon, authenticated;

-- 2. Atomic Order Creation RPC (prevents overselling, duplicate orders, and client price tampering)
CREATE OR REPLACE FUNCTION public.create_verified_order(
  p_items jsonb,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_shipping_address_line1 text,
  p_shipping_address_line2 text DEFAULT NULL,
  p_shipping_city text DEFAULT '',
  p_shipping_state text DEFAULT '',
  p_shipping_postal_code text DEFAULT '',
  p_shipping_country text DEFAULT 'India',
  p_payment_method text DEFAULT 'cod',
  p_customer_notes text DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_existing_order public.orders%ROWTYPE;
  v_store public.store_settings%ROWTYPE;
  v_item jsonb;
  v_product public.products%ROWTYPE;
  v_product_id uuid;
  v_qty integer;
  v_unit_price integer;
  v_line_total integer;
  v_subtotal integer := 0;
  v_shipping integer := 0;
  v_total integer := 0;
  v_order_id uuid;
  v_order_number text;
  v_primary_img text;
  v_created_order public.orders%ROWTYPE;
  v_payment_status text;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to place an order.';
  END IF;

  IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
    SELECT * INTO v_existing_order
    FROM public.orders
    WHERE idempotency_key = p_idempotency_key
      AND user_id = v_user_id;
    IF FOUND THEN
      RETURN v_existing_order;
    END IF;
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item.';
  END IF;

  IF length(trim(COALESCE(p_customer_name, ''))) = 0
     OR length(trim(COALESCE(p_customer_email, ''))) = 0
     OR length(trim(COALESCE(p_customer_phone, ''))) = 0
     OR length(trim(COALESCE(p_shipping_address_line1, ''))) = 0
     OR length(trim(COALESCE(p_shipping_city, ''))) = 0
     OR length(trim(COALESCE(p_shipping_state, ''))) = 0
     OR length(trim(COALESCE(p_shipping_postal_code, ''))) = 0 THEN
    RAISE EXCEPTION 'All required delivery and contact fields must be completed.';
  END IF;

  SELECT * INTO v_store FROM public.store_settings WHERE id = 1;
  IF p_payment_method = 'cod' AND NOT COALESCE(v_store.cod_enabled, true) THEN
    RAISE EXCEPTION 'Cash on Delivery is currently disabled by the store administrator.';
  ELSIF p_payment_method = 'manual_confirmation' AND NOT COALESCE(v_store.manual_payment_enabled, true) THEN
    RAISE EXCEPTION 'Manual payment confirmation is currently disabled by the store administrator.';
  ELSIF p_payment_method NOT IN ('cod', 'manual_confirmation') THEN
    RAISE EXCEPTION 'Unsupported or unavailable payment method: %', p_payment_method;
  END IF;

  v_payment_status := CASE
    WHEN p_payment_method = 'manual_confirmation' THEN 'Pending'
    ELSE 'Unpaid'
  END;

  -- Lock products in deterministic UUID order to prevent deadlocks and overselling
  FOR v_item IN
    SELECT elem
    FROM jsonb_array_elements(p_items) AS elem
    ORDER BY (elem ->> 'product_id')::uuid
  LOOP
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_qty := (v_item ->> 'quantity')::integer;

    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid quantity for product %.', v_product_id;
    END IF;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = v_product_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % not found.', v_product_id;
    END IF;

    IF v_product.status <> 'published' THEN
      RAISE EXCEPTION 'Product "%" is not currently available for purchase.', v_product.name;
    END IF;

    IF v_product.stock_quantity < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for "%". Available: %, Requested: %.',
        v_product.name, v_product.stock_quantity, v_qty;
    END IF;

    v_unit_price := COALESCE(v_product.discount_price_paise, v_product.price_paise);
    v_line_total := v_unit_price * v_qty;
    v_subtotal := v_subtotal + v_line_total;
  END LOOP;

  v_shipping := public.calculate_shipping_charge(v_subtotal, p_shipping_state);
  v_total := v_subtotal + v_shipping;

  v_order_number := 'AS-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 6));

  INSERT INTO public.orders (
    order_number,
    user_id,
    idempotency_key,
    customer_name,
    customer_email,
    customer_phone,
    shipping_address_line1,
    shipping_address_line2,
    shipping_city,
    shipping_state,
    shipping_postal_code,
    shipping_country,
    subtotal_paise,
    shipping_charge_paise,
    total_paise,
    currency,
    order_status,
    payment_method,
    payment_status,
    payment_amount_paise,
    customer_notes
  )
  VALUES (
    v_order_number,
    v_user_id,
    NULLIF(trim(COALESCE(p_idempotency_key, '')), ''),
    trim(p_customer_name),
    trim(p_customer_email),
    trim(p_customer_phone),
    trim(p_shipping_address_line1),
    NULLIF(trim(COALESCE(p_shipping_address_line2, '')), ''),
    trim(p_shipping_city),
    trim(p_shipping_state),
    trim(p_shipping_postal_code),
    COALESCE(NULLIF(trim(p_shipping_country), ''), 'India'),
    v_subtotal,
    v_shipping,
    v_total,
    'INR',
    'Pending',
    p_payment_method,
    v_payment_status,
    v_total,
    NULLIF(trim(COALESCE(p_customer_notes, '')), '')
  )
  RETURNING id INTO v_order_id;

  -- Insert order_items and atomically decrement stock
  FOR v_item IN
    SELECT elem
    FROM jsonb_array_elements(p_items) AS elem
    ORDER BY (elem ->> 'product_id')::uuid
  LOOP
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_qty := (v_item ->> 'quantity')::integer;

    SELECT * INTO v_product FROM public.products WHERE id = v_product_id;

    SELECT image_url INTO v_primary_img
    FROM public.product_images
    WHERE product_id = v_product_id
    ORDER BY is_primary DESC, display_order ASC
    LIMIT 1;

    v_unit_price := COALESCE(v_product.discount_price_paise, v_product.price_paise);
    v_line_total := v_unit_price * v_qty;

    INSERT INTO public.order_items (
      order_id,
      product_id,
      product_name,
      product_sku,
      product_image_url,
      unit_price_paise,
      quantity,
      line_total_paise
    )
    VALUES (
      v_order_id,
      v_product.id,
      v_product.name,
      v_product.sku,
      v_primary_img,
      v_unit_price,
      v_qty,
      v_line_total
    );

    UPDATE public.products
    SET stock_quantity = stock_quantity - v_qty
    WHERE id = v_product.id;
  END LOOP;

  SELECT * INTO v_created_order FROM public.orders WHERE id = v_order_id;
  RETURN v_created_order;
END;
$$;

REVOKE ALL ON FUNCTION public.create_verified_order(jsonb, text, text, text, text, text, text, text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_verified_order(jsonb, text, text, text, text, text, text, text, text, text, text, text, text) TO authenticated;

-- 3. Admin order status & cancellation handler (restores stock when cancelled)
CREATE OR REPLACE FUNCTION public.admin_update_order(
  p_order_id uuid,
  p_order_status text,
  p_payment_status text DEFAULT NULL,
  p_tracking_number text DEFAULT NULL,
  p_courier_name text DEFAULT NULL,
  p_admin_notes text DEFAULT NULL,
  p_cancelled_reason text DEFAULT NULL,
  p_transaction_reference text DEFAULT NULL
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_item RECORD;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Admin privileges required.';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order % not found.', p_order_id;
  END IF;

  IF v_order.order_status = 'Delivered' AND p_order_status = 'Cancelled' THEN
    RAISE EXCEPTION 'Delivered orders cannot be cancelled.';
  END IF;

  -- Restore stock if transitioning into Cancelled from a non-cancelled state
  IF v_order.order_status <> 'Cancelled' AND p_order_status = 'Cancelled' THEN
    FOR v_item IN SELECT product_id, quantity FROM public.order_items WHERE order_id = p_order_id
    LOOP
      IF v_item.product_id IS NOT NULL THEN
        UPDATE public.products
        SET stock_quantity = stock_quantity + v_item.quantity
        WHERE id = v_item.product_id;
      END IF;
    END LOOP;
  END IF;

  UPDATE public.orders
  SET
    order_status = p_order_status,
    payment_status = COALESCE(p_payment_status, payment_status),
    payment_confirmed_at = CASE
      WHEN p_payment_status = 'Paid' AND payment_confirmed_at IS NULL THEN now()
      ELSE payment_confirmed_at
    END,
    tracking_number = COALESCE(p_tracking_number, tracking_number),
    courier_name = COALESCE(p_courier_name, courier_name),
    admin_notes = COALESCE(p_admin_notes, admin_notes),
    cancelled_reason = CASE
      WHEN p_order_status = 'Cancelled' THEN COALESCE(p_cancelled_reason, cancelled_reason)
      ELSE cancelled_reason
    END,
    transaction_reference = COALESCE(p_transaction_reference, transaction_reference)
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  RETURN v_order;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_order(uuid, text, text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_update_order(uuid, text, text, text, text, text, text, text) TO authenticated;

-- 4. Verified Purchase Review Submission
CREATE OR REPLACE FUNCTION public.submit_verified_review(
  p_product_id uuid,
  p_rating integer,
  p_title text,
  p_comment text
)
RETURNS public.reviews
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_author text;
  v_review public.reviews%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be logged in to submit a review.';
  END IF;

  IF p_rating < 1 OR p_rating > 5 THEN
    RAISE EXCEPTION 'Rating must be between 1 and 5.';
  END IF;

  SELECT o.id INTO v_order_id
  FROM public.orders o
  JOIN public.order_items oi ON oi.order_id = o.id
  WHERE o.user_id = v_user_id
    AND oi.product_id = p_product_id
    AND o.order_status <> 'Cancelled'
  ORDER BY o.created_at DESC
  LIMIT 1;

  IF v_order_id IS NULL THEN
    RAISE EXCEPTION 'Only customers who have purchased this product can submit a verified review.';
  END IF;

  SELECT COALESCE(NULLIF(trim(full_name), ''), split_part(email, '@', 1))
  INTO v_author
  FROM public.profiles
  WHERE id = v_user_id;

  INSERT INTO public.reviews (
    product_id,
    user_id,
    order_id,
    author_name,
    rating,
    title,
    comment,
    is_verified_purchase,
    status
  )
  VALUES (
    p_product_id,
    v_user_id,
    v_order_id,
    COALESCE(v_author, 'Verified Collector'),
    p_rating,
    NULLIF(trim(COALESCE(p_title, '')), ''),
    trim(p_comment),
    true,
    'pending'
  )
  ON CONFLICT (product_id, user_id) DO UPDATE
    SET rating = EXCLUDED.rating,
        title = EXCLUDED.title,
        comment = EXCLUDED.comment,
        order_id = EXCLUDED.order_id,
        is_verified_purchase = true,
        status = 'pending',
        updated_at = now()
  RETURNING * INTO v_review;

  RETURN v_review;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_verified_review(uuid, integer, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_verified_review(uuid, integer, text, text) TO authenticated;

-- 5. Secure Admin Provisioning Helper (callable ONLY from service_role / Supabase SQL Editor / CLI)
CREATE OR REPLACE FUNCTION public.promote_user_to_admin(p_email text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE lower(email) = lower(trim(p_email))
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No user found in auth.users with email: %. Please sign up or create the user in Supabase Auth first.', p_email;
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'admin')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN 'Promoted ' || p_email || ' (user_id: ' || v_user_id::text || ') to admin.';
END;
$$;

-- Restrict execute strictly to postgres/service_role (NOT anon or authenticated)
REVOKE ALL ON FUNCTION public.promote_user_to_admin(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.promote_user_to_admin(text) FROM anon, authenticated;
