export type ProductStatus = 'draft' | 'published' | 'archived';

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  storage_path?: string | null;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  storage_path?: string | null;
  alt_text: string | null;
  display_order: number;
  is_primary: boolean;
  created_at?: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  sku: string;
  short_description: string | null;
  description: string;
  price_paise: number;
  discount_price_paise: number | null;
  stock_quantity: number;
  status: ProductStatus;
  is_featured: boolean;
  is_new_arrival: boolean;
  dimensions: string | null;
  edition_info: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  created_at: string;
  updated_at: string;
  category?: ProductCategory | null;
  images?: ProductImage[];
}

export interface ProductFilter {
  search?: string;
  categorySlug?: string;
  sortBy?: 'newest' | 'price_asc' | 'price_desc' | 'name_asc';
  featuredOnly?: boolean;
  newArrivalsOnly?: boolean;
  includeUnpublished?: boolean;
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string;
  order_id: string | null;
  author_name: string;
  rating: number;
  title: string | null;
  comment: string;
  is_verified_purchase: boolean;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  updated_at: string;
  product?: { id: string; name: string; slug: string } | null;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  sku: string;
  imageUrl: string;
  unitPricePaise: number;
  regularPricePaise: number;
  maxStock: number;
  quantity: number;
}
