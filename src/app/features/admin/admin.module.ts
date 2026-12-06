import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AdminGuard } from '../../core/guards/admin.guard';
import { SharedModule } from '../../shared/shared.module';
import { AdminLayoutComponent } from '../../layouts/admin-layout/admin-layout.component';
import { AdminLoginComponent } from './auth/admin-login.component';
import { AdminCategoriesComponent } from './categories/admin-categories.component';
import { AdminCustomersComponent } from './customers/admin-customers.component';
import { AdminDashboardComponent } from './dashboard/admin-dashboard.component';
import { AdminOrdersComponent } from './orders/admin-orders.component';
import { AdminProductsComponent } from './products/admin-products.component';
import { AdminReviewsComponent } from './reviews/admin-reviews.component';
import { AdminSettingsComponent } from './settings/admin-settings.component';

const routes: Routes = [
  { path: 'login', component: AdminLoginComponent },
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [AdminGuard],
    canActivateChild: [AdminGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: AdminDashboardComponent },
      { path: 'products', component: AdminProductsComponent },
      { path: 'categories', component: AdminCategoriesComponent },
      { path: 'orders', component: AdminOrdersComponent },
      { path: 'customers', component: AdminCustomersComponent },
      { path: 'reviews', component: AdminReviewsComponent },
      { path: 'settings', component: AdminSettingsComponent }
    ]
  }
];

@NgModule({
  declarations: [
    AdminLoginComponent,
    AdminLayoutComponent,
    AdminDashboardComponent,
    AdminProductsComponent,
    AdminCategoriesComponent,
    AdminOrdersComponent,
    AdminCustomersComponent,
    AdminReviewsComponent,
    AdminSettingsComponent
  ],
  imports: [SharedModule, RouterModule.forChild(routes)]
})
export class AdminModule {}
