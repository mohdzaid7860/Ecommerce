import { DOCUMENT } from '@angular/common';
import { Inject, Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { environment } from '../../../environments/environment';
import { StoreSettings } from '../models';
import { SupabaseService } from './supabase.service';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  id: 1,
  store_name: environment.brandPlaceholder.storeName,
  tagline: environment.brandPlaceholder.tagline,
  logo_url: null,
  favicon_url: null,
  primary_color: '#111113',
  secondary_color: '#d4572a',
  contact_email: environment.brandPlaceholder.contactEmail,
  contact_phone: '+91 00000 00000',
  store_address: 'Studio Address Placeholder, City, India',
  social_links: { instagram: '', behance: '', dribbble: '', youtube: '' },
  footer_content:
    'Independent graphic design & animation editions studio. Placeholder brand content configurable in Admin Settings.',
  currency: environment.brandPlaceholder.currency,
  announcement_enabled: true,
  announcement_text:
    'Limited-edition archival prints & tactile studio objects — Complimentary shipping over ₹2,500',
  cod_enabled: true,
  manual_payment_enabled: true,
  manual_payment_instructions:
    'Your order will be reviewed and confirmed by our studio before dispatch.',
  portfolio_items: []
};

@Injectable({
  providedIn: 'root'
})
export class StoreSettingsService {
  private readonly settingsSubject = new BehaviorSubject<StoreSettings>(
    DEFAULT_STORE_SETTINGS
  );
  readonly settings$ = this.settingsSubject.asObservable();

  constructor(
    private readonly supabase: SupabaseService,
    @Inject(DOCUMENT) private readonly document: Document
  ) {}

  get current(): StoreSettings {
    return this.settingsSubject.value;
  }

  async loadSettings(): Promise<StoreSettings> {
    if (!this.supabase.isConfigured) {
      this.applyThemeTokens(this.settingsSubject.value);
      return this.settingsSubject.value;
    }

    const { data, error } = await this.supabase.client
      .from('store_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (!error && data) {
      const merged: StoreSettings = {
        ...DEFAULT_STORE_SETTINGS,
        ...(data as StoreSettings),
        social_links: {
          ...DEFAULT_STORE_SETTINGS.social_links,
          ...((data as StoreSettings).social_links ?? {})
        },
        portfolio_items: Array.isArray((data as StoreSettings).portfolio_items)
          ? (data as StoreSettings).portfolio_items
          : []
      };
      this.settingsSubject.next(merged);
      this.applyThemeTokens(merged);
      return merged;
    }

    this.applyThemeTokens(this.settingsSubject.value);
    return this.settingsSubject.value;
  }

  async updateSettings(
    settings: Omit<StoreSettings, 'id' | 'updated_at'>
  ): Promise<StoreSettings> {
    const { data, error } = await this.supabase.client
      .from('store_settings')
      .upsert({ id: 1, ...settings }, { onConflict: 'id' })
      .select('*')
      .single();

    if (error) {
      throw new Error(`Failed to save store settings: ${error.message}`);
    }

    const updated = data as StoreSettings;
    this.settingsSubject.next(updated);
    this.applyThemeTokens(updated);
    return updated;
  }

  async uploadBrandAsset(file: File, kind: 'logo' | 'favicon'): Promise<string> {
    const res = await this.supabase.uploadImage(`brand/${kind}`, file);
    return res.publicUrl;
  }

  async subscribeNewsletter(email: string): Promise<void> {
    const { error } = await this.supabase.client
      .from('newsletter_subscribers')
      .insert({ email: email.trim().toLowerCase() });

    if (error) {
      if (error.code === '23505') {
        return; // Already subscribed
      }
      throw new Error(`Subscription failed: ${error.message}`);
    }
  }

  async submitContactMessage(input: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<void> {
    const { error } = await this.supabase.client.from('contact_messages').insert({
      name: input.name.trim(),
      email: input.email.trim(),
      subject: input.subject.trim(),
      message: input.message.trim()
    });

    if (error) {
      throw new Error(`Failed to send message: ${error.message}`);
    }
  }

  private applyThemeTokens(settings: StoreSettings): void {
    const root = this.document.documentElement;
    if (settings.primary_color) {
      root.style.setProperty('--brand-primary', settings.primary_color);
    }
    if (settings.secondary_color) {
      root.style.setProperty('--brand-accent', settings.secondary_color);
    }
    if (settings.favicon_url) {
      const iconEl = this.document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (iconEl) {
        iconEl.href = settings.favicon_url;
      }
    }
  }
}
