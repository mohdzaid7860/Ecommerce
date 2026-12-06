import { Injectable } from '@angular/core';
import { CustomerSummary, UserAddress, UserProfile } from '../models';
import { SupabaseService } from './supabase.service';

@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  constructor(private readonly supabase: SupabaseService) {}

  async updateMyProfile(userId: string, input: { full_name: string; phone: string | null }): Promise<UserProfile> {
    const { data, error } = await this.supabase.client
      .from('profiles')
      .update({
        full_name: input.full_name.trim(),
        phone: input.phone?.trim() || null
      })
      .eq('id', userId)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Failed to update profile: ${error.message}`);
    }
    return data as UserProfile;
  }

  async getMyAddresses(userId: string): Promise<UserAddress[]> {
    if (!this.supabase.isConfigured) {
      return [];
    }

    const { data, error } = await this.supabase.client
      .from('addresses')
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Unable to load saved addresses: ${error.message}`);
    }
    return (data ?? []) as UserAddress[];
  }

  async saveAddress(
    userId: string,
    input: Omit<UserAddress, 'id' | 'user_id' | 'created_at' | 'updated_at'> & { id?: string }
  ): Promise<UserAddress> {
    if (input.is_default) {
      await this.supabase.client
        .from('addresses')
        .update({ is_default: false })
        .eq('user_id', userId);
    }

    const payload = {
      user_id: userId,
      label: input.label.trim(),
      full_name: input.full_name.trim(),
      phone: input.phone.trim(),
      address_line1: input.address_line1.trim(),
      address_line2: input.address_line2?.trim() || null,
      city: input.city.trim(),
      state: input.state.trim(),
      postal_code: input.postal_code.trim(),
      country: input.country.trim() || 'India',
      is_default: input.is_default
    };

    if (input.id) {
      const { data, error } = await this.supabase.client
        .from('addresses')
        .update(payload)
        .eq('id', input.id)
        .eq('user_id', userId)
        .select('*')
        .single();
      if (error) {
        throw new Error(`Failed to update address: ${error.message}`);
      }
      return data as UserAddress;
    }

    const { data, error } = await this.supabase.client
      .from('addresses')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Failed to save address: ${error.message}`);
    }
    return data as UserAddress;
  }

  async deleteAddress(addressId: string, userId: string): Promise<void> {
    const { error } = await this.supabase.client
      .from('addresses')
      .delete()
      .eq('id', addressId)
      .eq('user_id', userId);

    if (error) {
      throw new Error(`Failed to remove address: ${error.message}`);
    }
  }

  async getCustomersAdmin(search = ''): Promise<CustomerSummary[]> {
    if (!this.supabase.isConfigured) {
      return [];
    }

    let query = this.supabase.client
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (search.trim()) {
      const term = search.trim();
      query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%`);
    }

    const [profilesRes, ordersRes] = await Promise.all([
      query,
      this.supabase.client
        .from('orders')
        .select('user_id, total_paise, order_status, created_at')
    ]);

    if (profilesRes.error) {
      throw new Error(`Unable to load customers: ${profilesRes.error.message}`);
    }

    const stats = new Map<
      string,
      { count: number; spent: number; lastAt: string | null }
    >();

    for (const o of (ordersRes.data ?? []) as Array<{
      user_id: string;
      total_paise: number;
      order_status: string;
      created_at: string;
    }>) {
      const cur = stats.get(o.user_id) ?? { count: 0, spent: 0, lastAt: null };
      cur.count += 1;
      if (o.order_status !== 'Cancelled') {
        cur.spent += o.total_paise;
      }
      if (!cur.lastAt || o.created_at > cur.lastAt) {
        cur.lastAt = o.created_at;
      }
      stats.set(o.user_id, cur);
    }

    return ((profilesRes.data ?? []) as UserProfile[]).map((profile) => {
      const s = stats.get(profile.id);
      return {
        profile,
        orderCount: s?.count ?? 0,
        totalSpentPaise: s?.spent ?? 0,
        lastOrderAt: s?.lastAt ?? null
      };
    });
  }
}
