# Zero-Experience Supabase Backend Setup Guide

You do **not** need to write any SQL or backend code manually. Everything is already written inside `supabase/migrations/` and `supabase/functions/`.

---

## Step 1 — Create Your Free Supabase Project
1. Go to [https://supabase.com](https://supabase.com) and sign in (or create a free account).
2. Click **New Project**.
3. Choose your organization, enter a project name (e.g. `atelier-studio`), set a strong database password (save it somewhere safe), and pick a region close to India (such as **Mumbai (`ap-south-1`)**).
4. Click **Create new project** and wait ~2 minutes for it to finish provisioning.
5. In your project dashboard, go to **Project Settings → General** and copy your **Reference ID** (a short string like `abcdefghijklmnop`).

---

## Step 2 — Log In to Supabase CLI & Push Migrations

Supabase CLI is already installed locally in this project (`devDependencies`), so you do **not** need `winget` or Scoop. Run these commands with `npx supabase` in PowerShell from the project root (`c:\Users\MOHD ZAID\Documents\GitHub\lukman`):

```powershell
# 1. Verify Supabase CLI works:
npx supabase --version

# 2. Log in (opens your browser to authorize securely — never share your password):
npx supabase login

# 3. Link this workspace to your Supabase project (replace with your Reference ID):
npx supabase link --project-ref YOUR_PROJECT_REFERENCE_ID

# 4. Apply all 4 database migrations to your remote Supabase project:
npx supabase db push --remote
```

### Optional: Load Demo Products (9 Sample Editions & 4 Categories)
If you want sample products right away to test the store:
```powershell
npx supabase db query --remote --file supabase/seed.sql
```
*(All demo products are clearly prefixed with `DEMO —` and can be edited or deleted anytime in the Admin Dashboard.)*

### Optional: Deploy the `place-order` Edge Function
```powershell
npx supabase functions deploy place-order
```
*(Note: Even before deploying the Edge Function, checkout works securely using the atomic PostgreSQL transaction `create_verified_order` deployed in Step 4.)*

---

## Step 3 — Connect Angular to Supabase
1. In the Supabase Dashboard, go to **Project Settings → API**.
2. Copy:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon / public** key (`eyJ...`)
   *(Never copy or paste the `service_role` secret key into frontend files!)*
3. Paste those two values into:
   - `src/environments/environment.ts`
   - `src/environments/environment.prod.ts`

---

## Step 4 — Create Your First Admin User Securely
There is intentionally **no** public "Register as Admin" page so attackers cannot make themselves admins.

To make yourself the first admin:
1. Start the app (`npm start`) and go to `http://localhost:4200/auth/register`.
2. Register normally with your own email and password (confirm email if Supabase email confirmation is enabled).
3. Open **Supabase Dashboard → SQL Editor → New Query** and run:
   ```sql
   SELECT public.promote_user_to_admin('your-admin-email@example.com');
   ```
4. Now visit `http://localhost:4200/admin/login` and sign in!

---

## Step 5 — Verify Storage & Security
- **Storage Bucket**: Migration `0003_storage_buckets.sql` automatically creates the `product-images` bucket (5 MB max, JPG/PNG/WebP/AVIF/SVG only) where anyone can view product photos and **only admins** can upload or delete images.
- **Row Level Security (RLS)**: Migration `0002_rls_policies.sql` ensures customers can only read/edit their own profile, addresses, and orders, and cannot alter prices, totals, payment statuses, or roles.
