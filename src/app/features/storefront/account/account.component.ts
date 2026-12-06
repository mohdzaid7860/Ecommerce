import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { Order, UserAddress } from '../../../core/models';
import { CustomerService } from '../../../core/services/customer.service';
import { NotificationService } from '../../../core/services/notification.service';
import { OrderService } from '../../../core/services/order.service';
import { SeoService } from '../../../core/services/seo.service';
import { StoreSettingsService } from '../../../core/services/store-settings.service';

@Component({
  selector: 'app-account',
  templateUrl: './account.component.html'
})
export class AccountComponent implements OnInit {
  activeTab: 'orders' | 'profile' | 'addresses' = 'orders';
  orders: Order[] = [];
  addresses: UserAddress[] = [];
  loading = true;
  savingProfile = false;
  savingAddress = false;
  editingAddressId: string | null = null;
  showAddressForm = false;

  readonly profileForm = this.fb.group({
    full_name: ['', [Validators.required, Validators.minLength(2)]],
    phone: ['']
  });

  readonly addressForm = this.fb.group({
    label: ['Home', [Validators.required]],
    full_name: ['', [Validators.required]],
    phone: ['', [Validators.required]],
    address_line1: ['', [Validators.required]],
    address_line2: [''],
    city: ['', [Validators.required]],
    state: ['', [Validators.required]],
    postal_code: ['', [Validators.required]],
    country: ['India', [Validators.required]],
    is_default: [false]
  });

  constructor(
    readonly authService: AuthService,
    private readonly orderService: OrderService,
    private readonly customerService: CustomerService,
    private readonly notifications: NotificationService,
    private readonly seoService: SeoService,
    private readonly settingsService: StoreSettingsService,
    private readonly fb: FormBuilder,
    private readonly router: Router
  ) {}

  async ngOnInit(): Promise<void> {
    this.seoService.setPageMeta({
      title: `My Account — ${this.settingsService.current.store_name}`,
      description: 'Manage your profile, saved delivery addresses, and order tracking.'
    });

    await this.loadAccountData();
  }

  async loadAccountData(): Promise<void> {
    const user = this.authService.currentUser;
    if (!user) {
      return;
    }

    this.loading = true;
    try {
      const profile = this.authService.currentProfile;
      if (profile) {
        this.profileForm.patchValue({
          full_name: profile.full_name,
          phone: profile.phone ?? ''
        });
      }

      const [orders, addresses] = await Promise.all([
        this.orderService.getMyOrders(user.id),
        this.customerService.getMyAddresses(user.id)
      ]);
      this.orders = orders;
      this.addresses = addresses;
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.loading = false;
    }
  }

  async saveProfile(): Promise<void> {
    const user = this.authService.currentUser;
    if (!user || this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.savingProfile = true;
    try {
      await this.customerService.updateMyProfile(user.id, {
        full_name: this.profileForm.controls.full_name.value ?? '',
        phone: this.profileForm.controls.phone.value || null
      });
      await this.authService.loadUserContext(user.id);
      this.notifications.success('Profile updated.');
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.savingProfile = false;
    }
  }

  startNewAddress(): void {
    this.editingAddressId = null;
    this.showAddressForm = true;
    this.addressForm.reset({
      label: 'Home',
      full_name: this.authService.currentProfile?.full_name ?? '',
      phone: this.authService.currentProfile?.phone ?? '',
      address_line1: '',
      address_line2: '',
      city: '',
      state: '',
      postal_code: '',
      country: 'India',
      is_default: this.addresses.length === 0
    });
  }

  editAddress(addr: UserAddress): void {
    this.editingAddressId = addr.id;
    this.showAddressForm = true;
    this.addressForm.patchValue({
      label: addr.label,
      full_name: addr.full_name,
      phone: addr.phone,
      address_line1: addr.address_line1,
      address_line2: addr.address_line2 ?? '',
      city: addr.city,
      state: addr.state,
      postal_code: addr.postal_code,
      country: addr.country,
      is_default: addr.is_default
    });
  }

  async saveAddress(): Promise<void> {
    const user = this.authService.currentUser;
    if (!user || this.addressForm.invalid) {
      this.addressForm.markAllAsTouched();
      return;
    }

    this.savingAddress = true;
    try {
      const val = this.addressForm.getRawValue();
      await this.customerService.saveAddress(user.id, {
        id: this.editingAddressId ?? undefined,
        label: val.label ?? 'Home',
        full_name: val.full_name ?? '',
        phone: val.phone ?? '',
        address_line1: val.address_line1 ?? '',
        address_line2: val.address_line2 || null,
        city: val.city ?? '',
        state: val.state ?? '',
        postal_code: val.postal_code ?? '',
        country: val.country ?? 'India',
        is_default: Boolean(val.is_default)
      });
      this.showAddressForm = false;
      this.addresses = await this.customerService.getMyAddresses(user.id);
      this.notifications.success('Address saved.');
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.savingAddress = false;
    }
  }

  async removeAddress(addressId: string): Promise<void> {
    const user = this.authService.currentUser;
    if (!user) {
      return;
    }
    try {
      await this.customerService.deleteAddress(addressId, user.id);
      this.addresses = this.addresses.filter((a) => a.id !== addressId);
      this.notifications.success('Address removed.');
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    }
  }

  async logout(): Promise<void> {
    await this.authService.signOut();
    await this.router.navigate(['/']);
  }
}
