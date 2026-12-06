import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../../core/guards/auth.guard';
import { SharedModule } from '../../shared/shared.module';
import { AccountComponent } from './account/account.component';
import { CustomerAuthComponent } from './auth/customer-auth.component';
import { CartComponent } from './cart/cart.component';
import { CheckoutComponent } from './checkout/checkout.component';
import { HomeComponent } from './home/home.component';
import { OrderDetailComponent } from './orders/order-detail.component';
import { InfoPagesComponent } from './pages/info-pages.component';
import { ProductDetailComponent } from './product-details/product-detail.component';
import { ProductsListComponent } from './products/products-list.component';

const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'shop', component: ProductsListComponent },
  { path: 'shop/:slug', component: ProductDetailComponent },
  { path: 'cart', component: CartComponent },
  { path: 'checkout', component: CheckoutComponent, canActivate: [AuthGuard] },
  { path: 'auth/login', component: CustomerAuthComponent, data: { mode: 'login' } },
  { path: 'auth/register', component: CustomerAuthComponent, data: { mode: 'register' } },
  { path: 'auth/forgot-password', component: CustomerAuthComponent, data: { mode: 'forgot' } },
  { path: 'auth/reset-password', component: CustomerAuthComponent, data: { mode: 'reset' } },
  { path: 'account', component: AccountComponent, canActivate: [AuthGuard] },
  { path: 'account/orders/:id', component: OrderDetailComponent, canActivate: [AuthGuard] },
  { path: 'about', component: InfoPagesComponent, data: { pageType: 'about' } },
  { path: 'contact', component: InfoPagesComponent, data: { pageType: 'contact' } },
  { path: 'faq', component: InfoPagesComponent, data: { pageType: 'faq' } },
  { path: 'policies/privacy', component: InfoPagesComponent, data: { pageType: 'privacy' } },
  { path: 'policies/terms', component: InfoPagesComponent, data: { pageType: 'terms' } },
  { path: 'policies/shipping', component: InfoPagesComponent, data: { pageType: 'shipping' } },
  { path: 'policies/returns', component: InfoPagesComponent, data: { pageType: 'returns' } }
];

@NgModule({
  declarations: [
    HomeComponent,
    ProductsListComponent,
    ProductDetailComponent,
    CartComponent,
    CheckoutComponent,
    CustomerAuthComponent,
    AccountComponent,
    OrderDetailComponent,
    InfoPagesComponent
  ],
  imports: [SharedModule, RouterModule.forChild(routes)]
})
export class StorefrontModule {}
