import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { EmptyStateComponent } from './components/empty-state/empty-state.component';
import { LottiePlayerComponent } from './components/lottie-player/lottie-player.component';
import { OrderTimelineComponent } from './components/order-timeline/order-timeline.component';
import { ProductCardComponent } from './components/product-card/product-card.component';
import { ProductSkeletonComponent } from './components/product-skeleton/product-skeleton.component';
import { ToastContainerComponent } from './components/toast-container/toast-container.component';
import { InrCurrencyPipe } from './pipes/inr-currency.pipe';

@NgModule({
  declarations: [
    InrCurrencyPipe,
    LottiePlayerComponent,
    ProductCardComponent,
    EmptyStateComponent,
    OrderTimelineComponent,
    ToastContainerComponent,
    ProductSkeletonComponent
  ],
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  exports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    InrCurrencyPipe,
    LottiePlayerComponent,
    ProductCardComponent,
    EmptyStateComponent,
    OrderTimelineComponent,
    ToastContainerComponent,
    ProductSkeletonComponent
  ]
})
export class SharedModule {}
