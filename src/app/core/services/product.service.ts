import { Injectable } from '@angular/core';
import { Product, ProductFilter, ProductImage, ProductStatus } from '../models';
import { SupabaseService } from './supabase.service';

export interface SaveProductInput {
  id?: string;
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
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  constructor(private readonly supabase: SupabaseService) {}

  async getProducts(filter: ProductFilter = {}): Promise<Product[]> {
    if (!this.supabase.isConfigured) {
      return [];
    }

    let query = this.supabase.client
      .from('products')
      .select(
        `
        *,
        category:product_categories(*),
        images:product_images(*)
      `
      );

    if (!filter.includeUnpublished) {
      query = query.eq('status', 'published');
    }

    if (filter.featuredOnly) {
      query = query.eq('is_featured', true);
    }

    if (filter.newArrivalsOnly) {
      query = query.eq('is_new_arrival', true);
    }

    if (filter.search && filter.search.trim().length > 0) {
      const term = filter.search.trim();
      query = query.or(`name.ilike.%${term}%,short_description.ilike.%${term}%,sku.ilike.%${term}%`);
    }

    switch (filter.sortBy) {
      case 'price_asc':
        query = query.order('price_paise', { ascending: true });
        break;
      case 'price_desc':
        query = query.order('price_paise', { ascending: false });
        break;
      case 'name_asc':
        query = query.order('name', { ascending: true });
        break;
      default:
        query = query.order('created_at', { ascending: false });
        break;
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Unable to load products: ${error.message}`);
    }

    let products = ((data ?? []) as Product[]).map((p) => this.normalizeImages(p));

    if (filter.categorySlug && filter.categorySlug !== 'all') {
      products = products.filter((p) => p.category?.slug === filter.categorySlug);
    }

    return products;
  }

  async getProductBySlug(slug: string, includeUnpublished = false): Promise<Product | null> {
    if (!this.supabase.isConfigured) {
      return null;
    }

    let query = this.supabase.client
      .from('products')
      .select(
        `
        *,
        category:product_categories(*),
        images:product_images(*)
      `
      )
      .eq('slug', slug);

    if (!includeUnpublished) {
      query = query.eq('status', 'published');
    }

    const { data, error } = await query.maybeSingle();
    if (error) {
      throw new Error(`Unable to load product details: ${error.message}`);
    }

    return data ? this.normalizeImages(data as Product) : null;
  }

  async getProductById(id: string): Promise<Product | null> {
    if (!this.supabase.isConfigured) {
      return null;
    }

    const { data, error } = await this.supabase.client
      .from('products')
      .select(
        `
        *,
        category:product_categories(*),
        images:product_images(*)
      `
      )
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`Unable to load product: ${error.message}`);
    }

    return data ? this.normalizeImages(data as Product) : null;
  }

  async getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
    if (!this.supabase.isConfigured) {
      return [];
    }

    let query = this.supabase.client
      .from('products')
      .select('*, category:product_categories(*), images:product_images(*)')
      .eq('status', 'published')
      .neq('id', product.id)
      .limit(limit);

    if (product.category_id) {
      query = query.eq('category_id', product.category_id);
    }

    const { data, error } = await query;
    if (error) {
      return [];
    }

    const list = ((data ?? []) as Product[]).map((p) => this.normalizeImages(p));
    if (list.length >= limit || !product.category_id) {
      return list;
    }

    const { data: fallback } = await this.supabase.client
      .from('products')
      .select('*, category:product_categories(*), images:product_images(*)')
      .eq('status', 'published')
      .neq('id', product.id)
      .limit(limit);

    const existingIds = new Set(list.map((i) => i.id));
    for (const p of (fallback ?? []) as Product[]) {
      if (!existingIds.has(p.id) && list.length < limit) {
        list.push(this.normalizeImages(p));
      }
    }
    return list;
  }

  async saveProduct(input: SaveProductInput): Promise<Product> {
    const payload = {
      category_id: input.category_id || null,
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase(),
      sku: input.sku.trim().toUpperCase(),
      short_description: input.short_description?.trim() || null,
      description: input.description.trim(),
      price_paise: Math.round(input.price_paise),
      discount_price_paise:
        input.discount_price_paise !== null && input.discount_price_paise > 0
          ? Math.round(input.discount_price_paise)
          : null,
      stock_quantity: Math.max(0, Math.round(input.stock_quantity)),
      status: input.status,
      is_featured: input.is_featured,
      is_new_arrival: input.is_new_arrival,
      dimensions: input.dimensions?.trim() || null,
      edition_info: input.edition_info?.trim() || null,
      meta_title: input.meta_title?.trim() || null,
      meta_description: input.meta_description?.trim() || null
    };

    if (input.id) {
      const { data, error } = await this.supabase.client
        .from('products')
        .update(payload)
        .eq('id', input.id)
        .select('*, category:product_categories(*), images:product_images(*)')
        .single();

      if (error) {
        throw new Error(`Failed to update product: ${error.message}`);
      }
      return this.normalizeImages(data as Product);
    }

    const { data, error } = await this.supabase.client
      .from('products')
      .insert(payload)
      .select('*, category:product_categories(*), images:product_images(*)')
      .single();

    if (error) {
      throw new Error(`Failed to create product: ${error.message}`);
    }
    return this.normalizeImages(data as Product);
  }

  async togglePublishStatus(productId: string, nextStatus: ProductStatus): Promise<void> {
    const { error } = await this.supabase.client
      .from('products')
      .update({ status: nextStatus })
      .eq('id', productId);

    if (error) {
      throw new Error(`Failed to update product status: ${error.message}`);
    }
  }

  async deleteProduct(productId: string): Promise<void> {
    const product = await this.getProductById(productId);
    const { error } = await this.supabase.client.from('products').delete().eq('id', productId);
    if (error) {
      throw new Error(`Unable to delete product: ${error.message}`);
    }

    if (product?.images) {
      for (const img of product.images) {
        if (img.storage_path) {
          await this.supabase.deleteStorageFile(img.storage_path).catch(() => undefined);
        }
      }
    }
  }

  async uploadAndAttachProductImage(
    productId: string,
    file: File,
    displayOrder: number,
    isPrimary: boolean,
    altText?: string
  ): Promise<ProductImage> {
    const uploaded = await this.supabase.uploadImage(`products/${productId}`, file);

    if (isPrimary) {
      await this.supabase.client
        .from('product_images')
        .update({ is_primary: false })
        .eq('product_id', productId);
    }

    const { data, error } = await this.supabase.client
      .from('product_images')
      .insert({
        product_id: productId,
        image_url: uploaded.publicUrl,
        storage_path: uploaded.storagePath,
        alt_text: altText || file.name,
        display_order: displayOrder,
        is_primary: isPrimary
      })
      .select('*')
      .single();

    if (error) {
      await this.supabase.deleteStorageFile(uploaded.storagePath).catch(() => undefined);
      throw new Error(`Failed to save product image metadata: ${error.message}`);
    }

    return data as ProductImage;
  }

  async updateProductImagesOrder(productId: string, images: ProductImage[]): Promise<void> {
    for (let idx = 0; idx < images.length; idx++) {
      const img = images[idx];
      const { error } = await this.supabase.client
        .from('product_images')
        .update({
          display_order: idx,
          is_primary: img.is_primary
        })
        .eq('id', img.id)
        .eq('product_id', productId);

      if (error) {
        throw new Error(`Failed to reorder images: ${error.message}`);
      }
    }
  }

  async deleteProductImage(image: ProductImage): Promise<void> {
    const { error } = await this.supabase.client
      .from('product_images')
      .delete()
      .eq('id', image.id);

    if (error) {
      throw new Error(`Failed to delete image: ${error.message}`);
    }

    if (image.storage_path) {
      await this.supabase.deleteStorageFile(image.storage_path).catch(() => undefined);
    }
  }

  private normalizeImages(product: Product): Product {
    const sorted = [...(product.images ?? [])].sort((a, b) => {
      if (a.is_primary !== b.is_primary) {
        return a.is_primary ? -1 : 1;
      }
      return a.display_order - b.display_order;
    });
    return {
      ...product,
      images: sorted
    };
  }
}
