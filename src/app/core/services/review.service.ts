import { Injectable } from '@angular/core';
import { Review } from '../models';
import { SupabaseService } from './supabase.service';

@Injectable({
  providedIn: 'root'
})
export class ReviewService {
  constructor(private readonly supabase: SupabaseService) {}

  async getApprovedReviewsForProduct(productId: string): Promise<Review[]> {
    if (!this.supabase.isConfigured) {
      return [];
    }

    const { data, error } = await this.supabase.client
      .from('reviews')
      .select('*')
      .eq('product_id', productId)
      .eq('status', 'approved')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Unable to load reviews: ${error.message}`);
    }
    return (data ?? []) as Review[];
  }

  async getRecentApprovedReviews(limit = 6): Promise<Review[]> {
    if (!this.supabase.isConfigured) {
      return [];
    }

    const { data, error } = await this.supabase.client
      .from('reviews')
      .select('*, product:products(id, name, slug)')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      return [];
    }
    return (data ?? []) as Review[];
  }

  async checkEligibility(productId: string, userId: string): Promise<boolean> {
    if (!this.supabase.isConfigured || !userId) {
      return false;
    }

    const { data, error } = await this.supabase.client
      .from('orders')
      .select('id, order_items!inner(product_id)')
      .eq('user_id', userId)
      .neq('order_status', 'Cancelled')
      .eq('order_items.product_id', productId)
      .limit(1);

    return !error && Array.isArray(data) && data.length > 0;
  }

  async submitVerifiedReview(input: {
    productId: string;
    rating: number;
    title: string;
    comment: string;
  }): Promise<Review> {
    const { data, error } = await this.supabase.client.rpc('submit_verified_review', {
      p_product_id: input.productId,
      p_rating: input.rating,
      p_title: input.title.trim(),
      p_comment: input.comment.trim()
    });

    if (error) {
      throw new Error(error.message);
    }

    return data as Review;
  }

  async getAllReviewsAdmin(statusFilter?: 'all' | 'pending' | 'approved' | 'rejected'): Promise<Review[]> {
    if (!this.supabase.isConfigured) {
      return [];
    }

    let query = this.supabase.client
      .from('reviews')
      .select('*, product:products(id, name, slug)')
      .order('created_at', { ascending: false });

    if (statusFilter && statusFilter !== 'all') {
      query = query.eq('status', statusFilter);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Unable to load reviews: ${error.message}`);
    }
    return (data ?? []) as Review[];
  }

  async updateReviewStatus(reviewId: string, status: 'approved' | 'rejected'): Promise<void> {
    const { error } = await this.supabase.client
      .from('reviews')
      .update({ status })
      .eq('id', reviewId);

    if (error) {
      throw new Error(`Failed to update review status: ${error.message}`);
    }
  }

  async deleteReview(reviewId: string): Promise<void> {
    const { error } = await this.supabase.client
      .from('reviews')
      .delete()
      .eq('id', reviewId);

    if (error) {
      throw new Error(`Failed to delete review: ${error.message}`);
    }
  }
}
