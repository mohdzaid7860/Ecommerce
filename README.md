# Atelier Studio — Creative E-Commerce Storefront & Admin Console

A full-stack, production-oriented e-commerce application built with **Angular 14**, **Bootstrap 5**, **custom SCSS**, **GSAP**, **Lottie**, and **Supabase** (PostgreSQL, Auth, Storage, Row Level Security, Atomic RPCs, and Edge Functions).

---

## Key Features

### Customer Storefront
- **Editorial Creative Design**: Full-screen kinetic hero, GSAP ScrollTrigger reveals (respecting `prefers-reduced-motion`), Lottie micro-animations, asymmetric product grid, hover secondary-image reveal, and skeleton loading states.
- **Live Catalog & Search**: Category filtering, debounced search, sorting, and real-time stock badges backed by Supabase PostgreSQL.
- **Product Detail Gallery**: Multi-image switcher, optical hover zoom + click lightbox modal, related editions, JSON-LD Product structured data, and verified buyer reviews.
- **Cart & Verified Checkout**: Guest cart persistence (`localStorage`), live stock checks, server-side INR paise shipping calculation (`calculate_shipping_charge`), admin-controlled COD / Manual Payment Confirmation options, and idempotent atomic order placement (`create_verified_order`).
- **Customer Account & Tracking**: Supabase Auth (Register, Login, Forgot/Reset Password), profile & address book CRUD, order history, and visual 6-step order tracking timeline with courier/AWB details.

### Secure Admin Dashboard (`/admin/login`)
- **Role-Based Protection**: Verified against `user_roles` (`role = 'admin'`) on Supabase and enforced on every table, storage bucket, and RPC via PostgreSQL RLS (`public.is_admin()`). No public admin registration route exists.
- **Overview Metrics**: Live revenue, order counts, active/completed orders, low-stock alerts, recent customer signups, and real-data order status chart.
- **Product & Category Management**: Create/edit/publish/unpublish products, upload & reorder multiple images in Supabase Storage (`product-images` bucket), and protect categories in use.
- **Orders, Reviews, Customers & Settings**: Manage fulfillment statuses, tracking numbers, payment confirmation, approve/reject/delete reviews, customize brand colors/logo/announcement/payment toggles, and configure shipping rates & free-delivery thresholds.

---

## Project Structure

```text
src/
  app/
    core/
      auth/            # AuthService (Supabase Auth + Role Context)
      guards/          # AuthGuard, AdminGuard
      interceptors/    # HttpErrorInterceptor
      models/          # Strict TypeScript interfaces
      services/        # Product, Category, Cart, Checkout, Order, Review, Customer, Admin, Shipping, StoreSettings, SEO, Motion, Notification, Supabase
    shared/
      components/      # ProductCard, EmptyState, OrderTimeline, LottiePlayer, ToastContainer, ProductSkeleton
      pipes/           # InrCurrencyPipe (paise -> INR)
    layouts/
      storefront-layout/
      admin-layout/
    features/
      storefront/      # Home, Shop, ProductDetail, Cart, Checkout, Auth, Account, Orders, InfoPages
      admin/           # Login, Dashboard, Products, Categories, Orders, Customers, Reviews, Settings
  assets/
    demo/              # Editorial placeholder SVG artwork for demo seed data
    lottie/            # Kinetic loader & empty state Lottie animations
  styles/              # Design tokens, typography, motion, components
supabase/
  migrations/          # 0001 schema, 0002 RLS, 0003 storage bucket, 0004 atomic business RPCs
  functions/           # place-order Edge Function
  seed.sql             # Clearly marked DEMO DATA (9 sample products, 4 categories)
scripts/
  setup-supabase.ps1   # Guided Windows CLI helper for Supabase linking & migrations
```

---

## Local Development

1. **Install dependencies** (requires Node.js 16+):
   ```bash
   npm install
   ```
2. **Configure Supabase environment**:
   - Follow [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for zero-experience step-by-step backend setup.
   - Update `src/environments/environment.ts` and `src/environments/environment.prod.ts` with your Supabase Project URL and Publishable/Anon Key (see `src/environments/environment.example.ts`).
   - **Never** put your Supabase `service_role` key in any Angular environment file.
3. **Run development server**:
   ```bash
   npm start
   ```
   Open `http://localhost:4200`.
4. **Run automated tests**:
   ```bash
   npm test -- --watch=false
   ```
5. **Production build**:
   ```bash
   npm run build
   ```

---

## Remaining Manual Configuration Checklist
- [ ] Create your Supabase project and copy Project Reference, Project URL, and Anon Key.
- [ ] Run database migrations (`supabase/migrations/*`) and optional demo data (`supabase/seed.sql`).
- [ ] Sign up your personal admin account in the storefront, then promote it via `SELECT public.promote_user_to_admin('your-email@example.com');` in the Supabase SQL Editor.
- [ ] Replace placeholder brand name, contact details, legal policies, and demo products via the Admin Dashboard (`/admin/login`).
- [ ] Update `src/sitemap.xml` and `src/robots.txt` domain URLs before deploying to production hosting (Vercel / Netlify / Cloudflare Pages).
