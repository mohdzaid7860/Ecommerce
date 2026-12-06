import { Component } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { CartService } from '../../core/services/cart.service';
import { StoreSettingsService } from '../../core/services/store-settings.service';
import { SupabaseService } from '../../core/services/supabase.service';

@Component({
  selector: 'app-storefront-layout',
  templateUrl: './storefront-layout.component.html',
  styleUrls: ['./storefront-layout.component.scss']
})
export class StorefrontLayoutComponent {
  mobileMenuOpen = false;
  setupBannerDismissed = false;
  readonly currentYear = new Date().getFullYear();

  constructor(
    readonly settingsService: StoreSettingsService,
    readonly cartService: CartService,
    readonly authService: AuthService,
    readonly supabaseService: SupabaseService
  ) {}

  toggleMobileMenu(): void {
    this.mobileMenuOpen = !this.mobileMenuOpen;
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen = false;
  }
}
