import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { StoreSettingsService } from '../../core/services/store-settings.service';
import { SupabaseService } from '../../core/services/supabase.service';

@Component({
  selector: 'app-admin-layout',
  templateUrl: './admin-layout.component.html',
  styleUrls: ['./admin-layout.component.scss']
})
export class AdminLayoutComponent {
  sidebarOpen = false;

  readonly navItems = [
    { label: 'Overview', route: '/admin/dashboard', icon: 'bi-grid-1x2' },
    { label: 'Products', route: '/admin/products', icon: 'bi-box-seam' },
    { label: 'Categories', route: '/admin/categories', icon: 'bi-tags' },
    { label: 'Orders', route: '/admin/orders', icon: 'bi-receipt' },
    { label: 'Customers', route: '/admin/customers', icon: 'bi-people' },
    { label: 'Reviews', route: '/admin/reviews', icon: 'bi-star' },
    { label: 'Store & Shipping', route: '/admin/settings', icon: 'bi-sliders' }
  ];

  constructor(
    readonly authService: AuthService,
    readonly settingsService: StoreSettingsService,
    readonly supabaseService: SupabaseService,
    private readonly router: Router
  ) {}

  async logout(): Promise<void> {
    await this.authService.signOut();
    await this.router.navigate(['/admin/login']);
  }
}
