import { Component, OnInit } from '@angular/core';
import { FormArray, FormBuilder, Validators } from '@angular/forms';
import { NotificationService } from '../../../core/services/notification.service';
import { ShippingService } from '../../../core/services/shipping.service';
import { StoreSettingsService } from '../../../core/services/store-settings.service';

@Component({
  selector: 'app-admin-settings',
  templateUrl: './admin-settings.component.html'
})
export class AdminSettingsComponent implements OnInit {
  savingStore = false;
  savingShipping = false;
  uploadingLogo = false;
  uploadingFavicon = false;

  readonly storeForm = this.fb.group({
    store_name: ['', [Validators.required]],
    tagline: ['', [Validators.required]],
    logo_url: [''],
    favicon_url: [''],
    primary_color: ['#111113', [Validators.required]],
    secondary_color: ['#d4572a', [Validators.required]],
    contact_email: ['', [Validators.required, Validators.email]],
    contact_phone: [''],
    store_address: [''],
    footer_content: [''],
    currency: ['INR', [Validators.required]],
    announcement_enabled: [true],
    announcement_text: [''],
    cod_enabled: [true],
    manual_payment_enabled: [true],
    manual_payment_instructions: [''],
    instagram: [''],
    behance: [''],
    dribbble: [''],
    youtube: [''],
    portfolio_items: this.fb.array([])
  });

  readonly shippingForm = this.fb.group({
    default_charge_inr: [150, [Validators.required, Validators.min(0)]],
    free_shipping_enabled: [true],
    free_shipping_threshold_inr: [2500, [Validators.required, Validators.min(0)]],
    estimated_delivery_message: ['', [Validators.required]],
    regional_rates: this.fb.array([])
  });

  constructor(
    private readonly settingsService: StoreSettingsService,
    private readonly shippingService: ShippingService,
    private readonly notifications: NotificationService,
    private readonly fb: FormBuilder
  ) {}

  get regionalRatesArray(): FormArray {
    return this.shippingForm.controls.regional_rates as FormArray;
  }

  get portfolioArray(): FormArray {
    return this.storeForm.controls.portfolio_items as FormArray;
  }

  async ngOnInit(): Promise<void> {
    const [store, shipping] = await Promise.all([
      this.settingsService.loadSettings(),
      this.shippingService.loadSettings()
    ]);

    this.storeForm.patchValue({
      store_name: store.store_name,
      tagline: store.tagline,
      logo_url: store.logo_url ?? '',
      favicon_url: store.favicon_url ?? '',
      primary_color: store.primary_color,
      secondary_color: store.secondary_color,
      contact_email: store.contact_email,
      contact_phone: store.contact_phone,
      store_address: store.store_address,
      footer_content: store.footer_content,
      currency: store.currency,
      announcement_enabled: store.announcement_enabled,
      announcement_text: store.announcement_text,
      cod_enabled: store.cod_enabled,
      manual_payment_enabled: store.manual_payment_enabled,
      manual_payment_instructions: store.manual_payment_instructions,
      instagram: store.social_links.instagram ?? '',
      behance: store.social_links.behance ?? '',
      dribbble: store.social_links.dribbble ?? '',
      youtube: store.social_links.youtube ?? ''
    });

    this.portfolioArray.clear();
    for (const item of store.portfolio_items) {
      this.portfolioArray.push(
        this.fb.group({
          title: [item.title, Validators.required],
          discipline: [item.discipline, Validators.required],
          year: [item.year, Validators.required],
          image_url: [item.image_url, Validators.required]
        })
      );
    }

    this.shippingForm.patchValue({
      default_charge_inr: shipping.default_charge_paise / 100,
      free_shipping_enabled: shipping.free_shipping_enabled,
      free_shipping_threshold_inr: shipping.free_shipping_threshold_paise / 100,
      estimated_delivery_message: shipping.estimated_delivery_message
    });

    this.regionalRatesArray.clear();
    for (const rate of shipping.regional_rates) {
      this.regionalRatesArray.push(
        this.fb.group({
          state: [rate.state, Validators.required],
          charge_inr: [rate.charge_paise / 100, [Validators.required, Validators.min(0)]]
        })
      );
    }
  }

  addRegionalRate(): void {
    this.regionalRatesArray.push(
      this.fb.group({
        state: ['', Validators.required],
        charge_inr: [120, [Validators.required, Validators.min(0)]]
      })
    );
  }

  removeRegionalRate(index: number): void {
    this.regionalRatesArray.removeAt(index);
  }

  addPortfolioItem(): void {
    this.portfolioArray.push(
      this.fb.group({
        title: ['', Validators.required],
        discipline: ['Motion Direction', Validators.required],
        year: [String(new Date().getFullYear()), Validators.required],
        image_url: ['assets/demo/prod-01.svg', Validators.required]
      })
    );
  }

  removePortfolioItem(index: number): void {
    this.portfolioArray.removeAt(index);
  }

  async onBrandAssetUpload(event: Event, kind: 'logo' | 'favicon'): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    if (kind === 'logo') {
      this.uploadingLogo = true;
    } else {
      this.uploadingFavicon = true;
    }

    try {
      const url = await this.settingsService.uploadBrandAsset(file, kind);
      this.storeForm.patchValue(kind === 'logo' ? { logo_url: url } : { favicon_url: url });
      this.notifications.success(`${kind === 'logo' ? 'Logo' : 'Favicon'} uploaded.`);
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.uploadingLogo = false;
      this.uploadingFavicon = false;
      input.value = '';
    }
  }

  async saveStoreSettings(): Promise<void> {
    if (this.storeForm.invalid) {
      this.storeForm.markAllAsTouched();
      return;
    }
    this.savingStore = true;
    try {
      const v = this.storeForm.getRawValue();
      await this.settingsService.updateSettings({
        store_name: v.store_name ?? '',
        tagline: v.tagline ?? '',
        logo_url: v.logo_url || null,
        favicon_url: v.favicon_url || null,
        primary_color: v.primary_color ?? '#111113',
        secondary_color: v.secondary_color ?? '#d4572a',
        contact_email: v.contact_email ?? '',
        contact_phone: v.contact_phone ?? '',
        store_address: v.store_address ?? '',
        footer_content: v.footer_content ?? '',
        currency: v.currency ?? 'INR',
        announcement_enabled: Boolean(v.announcement_enabled),
        announcement_text: v.announcement_text ?? '',
        cod_enabled: Boolean(v.cod_enabled),
        manual_payment_enabled: Boolean(v.manual_payment_enabled),
        manual_payment_instructions: v.manual_payment_instructions ?? '',
        social_links: {
          instagram: v.instagram ?? '',
          behance: v.behance ?? '',
          dribbble: v.dribbble ?? '',
          youtube: v.youtube ?? ''
        },
        portfolio_items: this.portfolioArray.getRawValue()
      });
      this.notifications.success('Website & payment settings saved.');
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.savingStore = false;
    }
  }

  async saveShippingSettings(): Promise<void> {
    if (this.shippingForm.invalid) {
      this.shippingForm.markAllAsTouched();
      return;
    }
    this.savingShipping = true;
    try {
      const v = this.shippingForm.getRawValue();
      const rawRates = this.regionalRatesArray.getRawValue() as Array<{
        state: string;
        charge_inr: number;
      }>;
      await this.shippingService.updateSettings({
        default_charge_paise: Math.round((Number(v.default_charge_inr) || 0) * 100),
        free_shipping_enabled: Boolean(v.free_shipping_enabled),
        free_shipping_threshold_paise: Math.round(
          (Number(v.free_shipping_threshold_inr) || 0) * 100
        ),
        estimated_delivery_message: v.estimated_delivery_message ?? '',
        regional_rates: rawRates.map((r) => ({
          state: r.state,
          charge_paise: Math.round((Number(r.charge_inr) || 0) * 100)
        }))
      });
      this.notifications.success('Shipping settings updated in backend.');
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.savingShipping = false;
    }
  }
}
