import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { ShippingSettings } from '../models';
import { SupabaseService } from './supabase.service';

export const DEFAULT_SHIPPING_SETTINGS: ShippingSettings = {
  id: 1,
  default_charge_paise: 15000,
  free_shipping_enabled: true,
  free_shipping_threshold_paise: 250000,
  regional_rates: [],
  estimated_delivery_message:
    'Dispatched within 2-4 business days. Estimated delivery in 4-7 business days across India.'
};

@Injectable({
  providedIn: 'root'
})
export class ShippingService {
  private readonly settingsSubject = new BehaviorSubject<ShippingSettings>(
    DEFAULT_SHIPPING_SETTINGS
  );
  readonly settings$ = this.settingsSubject.asObservable();

  constructor(private readonly supabase: SupabaseService) {}

  get currentSettings(): ShippingSettings {
    return this.settingsSubject.value;
  }

  async loadSettings(): Promise<ShippingSettings> {
    if (!this.supabase.isConfigured) {
      return this.settingsSubject.value;
    }

    const { data, error } = await this.supabase.client
      .from('shipping_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (error) {
      throw new Error(`Unable to load shipping settings: ${error.message}`);
    }

    if (data) {
      const normalized: ShippingSettings = {
        ...DEFAULT_SHIPPING_SETTINGS,
        ...(data as ShippingSettings),
        regional_rates: Array.isArray((data as ShippingSettings).regional_rates)
          ? (data as ShippingSettings).regional_rates
          : []
      };
      this.settingsSubject.next(normalized);
      return normalized;
    }

    return this.settingsSubject.value;
  }

  /**
   * Queries backend PostgreSQL function `calculate_shipping_charge` so delivery
   * charges are always computed authoritatively on the backend.
   */
  async calculateBackendShippingCharge(subtotalPaise: number, state = ''): Promise<number> {
    if (subtotalPaise <= 0) {
      return 0;
    }

    if (!this.supabase.isConfigured) {
      return this.estimateLocalShippingCharge(subtotalPaise, state);
    }

    const { data, error } = await this.supabase.client.rpc('calculate_shipping_charge', {
      p_subtotal_paise: Math.round(subtotalPaise),
      p_state: state.trim()
    });

    if (error || typeof data !== 'number') {
      return this.estimateLocalShippingCharge(subtotalPaise, state);
    }

    return data;
  }

  estimateLocalShippingCharge(subtotalPaise: number, state = ''): number {
    if (subtotalPaise <= 0) {
      return 0;
    }
    const s = this.settingsSubject.value;
    if (s.free_shipping_enabled && subtotalPaise >= s.free_shipping_threshold_paise) {
      return 0;
    }
    const cleanState = state.trim().toLowerCase();
    if (cleanState) {
      const match = s.regional_rates.find(
        (r) => r.state.trim().toLowerCase() === cleanState
      );
      if (match) {
        return Math.max(0, match.charge_paise);
      }
    }
    return Math.max(0, s.default_charge_paise);
  }

  async updateSettings(settings: Omit<ShippingSettings, 'id' | 'updated_at'>): Promise<ShippingSettings> {
    const payload = {
      id: 1,
      default_charge_paise: Math.max(0, Math.round(settings.default_charge_paise)),
      free_shipping_enabled: settings.free_shipping_enabled,
      free_shipping_threshold_paise: Math.max(
        0,
        Math.round(settings.free_shipping_threshold_paise)
      ),
      regional_rates: settings.regional_rates.map((r) => ({
        state: r.state.trim(),
        charge_paise: Math.max(0, Math.round(r.charge_paise))
      })),
      estimated_delivery_message: settings.estimated_delivery_message.trim()
    };

    const { data, error } = await this.supabase.client
      .from('shipping_settings')
      .upsert(payload, { onConflict: 'id' })
      .select('*')
      .single();

    if (error) {
      throw new Error(`Failed to save shipping settings: ${error.message}`);
    }

    const updated = data as ShippingSettings;
    this.settingsSubject.next(updated);
    return updated;
  }
}
