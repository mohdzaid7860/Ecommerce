// Copy this file to environment.ts (dev) and environment.prod.ts (prod)
// Never place Supabase service_role keys or private secrets in frontend environment files.

export const environment = {
  production: false,
  supabaseUrl: 'https://YOUR_PROJECT_REF.supabase.co',
  supabaseAnonKey: 'YOUR_SUPABASE_PUBLISHABLE_ANON_KEY',
  storageBucket: 'product-images',
  brandPlaceholder: {
    storeName: 'ATELIER STUDIO [PLACEHOLDER]',
    tagline: 'Graphic Design & Motion Editions',
    contactEmail: 'studio@example.com',
    currency: 'INR',
    currencySymbol: '₹'
  }
};
