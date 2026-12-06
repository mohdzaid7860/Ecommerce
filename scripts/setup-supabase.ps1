# Guided Supabase Setup Script (Windows PowerShell)
param(
  [Parameter(Mandatory = $true)]
  [string]$ProjectRef
)

$ErrorActionPreference = 'Stop'

Write-Host "Checking local Supabase CLI..." -ForegroundColor Cyan
npx supabase --version

Write-Host "Step 1: Authenticate Supabase CLI in browser..." -ForegroundColor Cyan
npx supabase login

Write-Host "Step 2: Linking workspace to project $ProjectRef..." -ForegroundColor Cyan
npx supabase link --project-ref $ProjectRef

Write-Host "Step 3: Pushing database schema, RLS policies, storage bucket, and RPC functions..." -ForegroundColor Cyan
npx supabase db push --remote

Write-Host "Step 4: Deploying place-order Edge Function..." -ForegroundColor Cyan
npx supabase functions deploy place-order

Write-Host "`nDone! Next steps:" -ForegroundColor Green
Write-Host "1. Paste your Project URL and anon key into src/environments/environment.ts and src/environments/environment.prod.ts"
Write-Host "2. Register your user at /auth/register, then run in Supabase SQL Editor:"
Write-Host "   SELECT public.promote_user_to_admin('your-email@example.com');"
