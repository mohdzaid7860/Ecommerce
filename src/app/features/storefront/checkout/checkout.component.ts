import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { CartItem, StoreSettings, UserAddress } from '../../../core/models';
import { CartService } from '../../../core/services/cart.service';
import { CheckoutService } from '../../../core/services/checkout.service';
import { CustomerService } from '../../../core/services/customer.service';
import { NotificationService } from '../../../core/services/notification.service';
import { SeoService } from '../../../core/services/seo.service';
import { ShippingService } from '../../../core/services/shipping.service';
import { StoreSettingsService } from '../../../core/services/store-settings.service';

@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.component.html'
})
export class CheckoutComponent implements OnInit {
  savedAddresses: UserAddress[] = [];
  storeSettings: StoreSettings = this.settingsService.current;
  shippingChargePaise = 0;
  calculatingShipping = false;
  validatingStock = false;
  submitting = false;
  stockIssues: string[] = [];
  estimatedDeliveryMessage = '';

  private idempotencyKey = this.checkoutService.generateIdempotencyKey();

  readonly checkoutForm = this.fb.group({
    customer_name: ['', [Validators.required, Validators.minLength(2)]],
    customer_email: ['', [Validators.required, Validators.email]],
    customer_phone: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s]{8,16}$/)]],
    shipping_address_line1: ['', [Validators.required, Validators.minLength(5)]],
    shipping_address_line2: [''],
    shipping_city: ['', [Validators.required]],
    shipping_state: ['', [Validators.required]],
    shipping_postal_code: ['', [Validators.required, Validators.pattern(/^[0-9A-Za-z\-\s]{4,10}$/)]],
    shipping_country: ['India', [Validators.required]],
    payment_method: ['cod' as 'cod' | 'manual_confirmation', [Validators.required]],
    customer_notes: [''],
    save_address: [true]
  });

  constructor(
    readonly cartService: CartService,
    private readonly authService: AuthService,
    private readonly customerService: CustomerService,
    private readonly checkoutService: CheckoutService,
    private readonly shippingService: ShippingService,
    private readonly settingsService: StoreSettingsService,
    private readonly notifications: NotificationService,
    private readonly seoService: SeoService,
    private readonly fb: FormBuilder,
    private readonly router: Router
  ) {}

  get items(): CartItem[] {
    return this.cartService.items;
  }

  get subtotalPaise(): number {
    return this.cartService.subtotalPaise;
  }

  get totalPaise(): number {
    return this.subtotalPaise + this.shippingChargePaise;
  }

  get noPaymentMethodEnabled(): boolean {
    return !this.storeSettings.cod_enabled && !this.storeSettings.manual_payment_enabled;
  }

  async ngOnInit(): Promise<void> {
    this.seoService.setPageMeta({
      title: `Checkout — ${this.settingsService.current.store_name}`,
      description: 'Complete delivery details and confirm your edition order.'
    });

    this.storeSettings = await this.settingsService.loadSettings();
    const defaultMethod = this.storeSettings.cod_enabled
      ? 'cod'
      : 'manual_confirmation';
    this.checkoutForm.patchValue({ payment_method: defaultMethod });

    const shippingSettings = await this.shippingService.loadSettings();
    this.estimatedDeliveryMessage = shippingSettings.estimated_delivery_message;

    const user = this.authService.currentUser;
    const profile = this.authService.currentProfile;
    if (user) {
      this.checkoutForm.patchValue({
        customer_name: profile?.full_name || '',
        customer_email: profile?.email || user.email || '',
        customer_phone: profile?.phone || ''
      });

      try {
        this.savedAddresses = await this.customerService.getMyAddresses(user.id);
        const def = this.savedAddresses.find((a) => a.is_default) ?? this.savedAddresses[0];
        if (def) {
          this.applyAddress(def);
        }
      } catch {
        // Non-blocking if user has no addresses yet
      }
    }

    await this.recalculateShipping();
    await this.checkStock();
  }

  applyAddress(address: UserAddress): void {
    this.checkoutForm.patchValue({
      customer_name: address.full_name,
      customer_phone: address.phone,
      shipping_address_line1: address.address_line1,
      shipping_address_line2: address.address_line2 || '',
      shipping_city: address.city,
      shipping_state: address.state,
      shipping_postal_code: address.postal_code,
      shipping_country: address.country || 'India',
      save_address: false
    });
    this.recalculateShipping();
  }

  async recalculateShipping(): Promise<void> {
    this.calculatingShipping = true;
    try {
      const state = this.checkoutForm.controls.shipping_state.value ?? '';
      this.shippingChargePaise = await this.shippingService.calculateBackendShippingCharge(
        this.subtotalPaise,
        state
      );
    } finally {
      this.calculatingShipping = false;
    }
  }

  async checkStock(): Promise<boolean> {
    if (this.items.length === 0) {
      return false;
    }
    this.validatingStock = true;
    try {
      const result = await this.checkoutService.validateCartStock(this.items);
      this.stockIssues = result.issues;
      return result.valid;
    } catch (err) {
      this.stockIssues = [this.notifications.extractErrorMessage(err)];
      return false;
    } finally {
      this.validatingStock = false;
    }
  }

  async submitOrder(): Promise<void> {
    if (this.items.length === 0 || this.noPaymentMethodEnabled) {
      return;
    }
    if (this.checkoutForm.invalid) {
      this.checkoutForm.markAllAsTouched();
      this.notifications.error('Please fill in all required delivery fields.');
      return;
    }

    this.submitting = true;
    try {
      const stockOk = await this.checkStock();
      if (!stockOk) {
        this.notifications.error('Please resolve inventory availability issues before placing your order.');
        return;
      }

      const raw = this.checkoutForm.getRawValue();
      const order = await this.checkoutService.placeOrder({
        items: this.items.map((i) => ({ product_id: i.productId, quantity: i.quantity })),
        customer_name: raw.customer_name ?? '',
        customer_email: raw.customer_email ?? '',
        customer_phone: raw.customer_phone ?? '',
        shipping_address_line1: raw.shipping_address_line1 ?? '',
        shipping_address_line2: raw.shipping_address_line2 || null,
        shipping_city: raw.shipping_city ?? '',
        shipping_state: raw.shipping_state ?? '',
        shipping_postal_code: raw.shipping_postal_code ?? '',
        shipping_country: raw.shipping_country ?? 'India',
        payment_method: raw.payment_method ?? 'cod',
        customer_notes: raw.customer_notes || null,
        idempotency_key: this.idempotencyKey
      });

      const user = this.authService.currentUser;
      if (user && raw.save_address) {
        await this.customerService
          .saveAddress(user.id, {
            label: 'Checkout Address',
            full_name: raw.customer_name ?? '',
            phone: raw.customer_phone ?? '',
            address_line1: raw.shipping_address_line1 ?? '',
            address_line2: raw.shipping_address_line2 || null,
            city: raw.shipping_city ?? '',
            state: raw.shipping_state ?? '',
            postal_code: raw.shipping_postal_code ?? '',
            country: raw.shipping_country ?? 'India',
            is_default: this.savedAddresses.length === 0
          })
          .catch(() => undefined);
      }

      this.cartService.clear();
      this.idempotencyKey = this.checkoutService.generateIdempotencyKey();
      this.notifications.success(`Order ${order.order_number} placed successfully!`);
      await this.router.navigate(['/account/orders', order.id]);
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.submitting = false;
    }
  }
}
