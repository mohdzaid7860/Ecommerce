-- ============================================================================
-- Migration 0005: Explicit Least-Privilege PostgreSQL Role Grants
-- Ensures Supabase `anon` and `authenticated` roles have exact table-level
-- privileges while RLS policies enforce row-level isolation & admin checks.
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Public catalog & storefront config (read-only for anon)
GRANT SELECT ON public.store_settings TO anon, authenticated;
GRANT SELECT ON public.shipping_settings TO anon, authenticated;
GRANT SELECT ON public.product_categories TO anon, authenticated;
GRANT SELECT ON public.products TO anon, authenticated;
GRANT SELECT ON public.product_images TO anon, authenticated;
GRANT SELECT ON public.reviews TO anon, authenticated;

-- Public lead capture forms (insert-only for anon)
GRANT INSERT ON public.newsletter_subscribers TO anon, authenticated;
GRANT INSERT ON public.contact_messages TO anon, authenticated;

-- Customer self-service tables (RLS restricts to auth.uid() = user_id)
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.addresses TO authenticated;
GRANT SELECT ON public.orders TO authenticated;
GRANT SELECT ON public.order_items TO authenticated;

-- Admin-managed tables (RLS `public.is_admin()` blocks non-admin writes)
GRANT INSERT, UPDATE ON public.store_settings TO authenticated;
GRANT INSERT, UPDATE ON public.shipping_settings TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_categories TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_images TO authenticated;
GRANT UPDATE, DELETE ON public.reviews TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.contact_messages TO authenticated;
GRANT SELECT ON public.newsletter_subscribers TO authenticated;
