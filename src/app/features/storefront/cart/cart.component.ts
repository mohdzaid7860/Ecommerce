import { Component, OnInit } from '@angular/core';
import { CartItem, ShippingSettings } from '../../../core/models';
import { CartService } from '../../../core/services/cart.service';
import { NotificationService } from '../../../core/services/notification.service';
import { SeoService } from '../../../core/services/seo.service';
import {
  DEFAULT_SHIPPING_SETTINGS,
  ShippingService
} from '../../../core/services/shipping.service';
import { StoreSettingsService } from '../../../core/services/store-settings.service';

@Component({
  selector: 'app-cart',
  templateUrl: './cart.component.html'
})
export class CartComponent implements OnInit {
  shippingSettings: ShippingSettings = DEFAULT_SHIPPING_SETTINGS;
  estimatedShippingPaise = 0;
  loadingShipping = false;

  constructor(
    readonly cartService: CartService,
    private readonly shippingService: ShippingService,
    private readonly notifications: NotificationService,
    private readonly seoService: SeoService,
    private readonly settingsService: StoreSettingsService
  ) {}

  async ngOnInit(): Promise<void> {
    this.seoService.setPageMeta({
      title: `Shopping Bag — ${this.settingsService.current.store_name}`,
      description: 'Review your selected editions before checkout.'
    });

    await this.refreshShippingEstimate();
  }

  get subtotalPaise(): number {
    return this.cartService.subtotalPaise;
  }

  get finalTotalPaise(): number {
    return this.subtotalPaise + this.estimatedShippingPaise;
  }

  get freeShippingRemainingPaise(): number {
    if (!this.shippingSettings.free_shipping_enabled) {
      return 0;
    }
    return Math.max(
      0,
      this.shippingSettings.free_shipping_threshold_paise - this.subtotalPaise
    );
  }

  async refreshShippingEstimate(): Promise<void> {
    this.loadingShipping = true;
    try {
      this.shippingSettings = await this.shippingService.loadSettings();
      this.estimatedShippingPaise =
        await this.shippingService.calculateBackendShippingCharge(this.subtotalPaise);
    } catch {
      this.estimatedShippingPaise = this.shippingService.estimateLocalShippingCharge(
        this.subtotalPaise
      );
    } finally {
      this.loadingShipping = false;
    }
  }

  async changeQuantity(item: CartItem, delta: number): Promise<void> {
    try {
      this.cartService.updateQuantity(item.productId, item.quantity + delta);
      await this.refreshShippingEstimate();
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    }
  }

  async removeItem(productId: string): Promise<void> {
    this.cartService.removeItem(productId);
    await this.refreshShippingEstimate();
  }
}
