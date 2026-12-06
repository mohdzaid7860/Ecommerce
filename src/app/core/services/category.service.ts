import { Injectable } from '@angular/core';
import { ProductCategory } from '../models';
import { SupabaseService } from './supabase.service';

export interface SaveCategoryInput {
  id?: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  storage_path?: string | null;
  is_active: boolean;
  display_order: number;
}

@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  constructor(private readonly supabase: SupabaseService) {}

  async getCategories(includeInactive = false): Promise<ProductCategory[]> {
    if (!this.supabase.isConfigured) {
      return [];
    }

    let query = this.supabase.client
      .from('product_categories')
      .select('*')
      .order('display_order', { ascending: true })
      .order('name', { ascending: true });

    if (!includeInactive) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Unable to load categories: ${error.message}`);
    }
    return (data ?? []) as ProductCategory[];
  }

  async saveCategory(input: SaveCategoryInput): Promise<ProductCategory> {
    const payload = {
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase(),
      description: input.description?.trim() || null,
      image_url: input.image_url?.trim() || null,
      storage_path: input.storage_path || null,
      is_active: input.is_active,
      display_order: input.display_order
    };

    if (input.id) {
      const { data, error } = await this.supabase.client
        .from('product_categories')
        .update(payload)
        .eq('id', input.id)
        .select('*')
        .single();
      if (error) {
        throw new Error(`Failed to update category: ${error.message}`);
      }
      return data as ProductCategory;
    }

    const { data, error } = await this.supabase.client
      .from('product_categories')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Failed to create category: ${error.message}`);
    }
    return data as ProductCategory;
  }

  async uploadCategoryImage(file: File): Promise<{ publicUrl: string; storagePath: string }> {
    return this.supabase.uploadImage('categories', file);
  }

  async getCategoryProductCount(categoryId: string): Promise<number> {
    const { count, error } = await this.supabase.client
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', categoryId);

    if (error) {
      throw new Error(`Failed to check category usage: ${error.message}`);
    }
    return count ?? 0;
  }

  async deleteCategory(categoryId: string, reassignToCategoryId?: string | null): Promise<void> {
    const inUseCount = await this.getCategoryProductCount(categoryId);

    if (inUseCount > 0) {
      if (reassignToCategoryId === undefined) {
        throw new Error(
          `This category has ${inUseCount} assigned product(s). Reassign them to another category or clear their category before deleting.`
        );
      }

      const { error: reassignErr } = await this.supabase.client
        .from('products')
        .update({ category_id: reassignToCategoryId })
        .eq('category_id', categoryId);

      if (reassignErr) {
        throw new Error(`Failed to reassign associated products: ${reassignErr.message}`);
      }
    }

    const { error } = await this.supabase.client
      .from('product_categories')
      .delete()
      .eq('id', categoryId);

    if (error) {
      throw new Error(`Failed to delete category: ${error.message}`);
    }
  }
}
