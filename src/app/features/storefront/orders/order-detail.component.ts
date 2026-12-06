import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Order, OrderItem } from '../../../core/models';
import { NotificationService } from '../../../core/services/notification.service';
import { OrderService } from '../../../core/services/order.service';
import { ReviewService } from '../../../core/services/review.service';
import { SeoService } from '../../../core/services/seo.service';
import { StoreSettingsService } from '../../../core/services/store-settings.service';

@Component({
  selector: 'app-order-detail',
  templateUrl: './order-detail.component.html'
})
export class OrderDetailComponent implements OnInit {
  order: Order | null = null;
  loading = true;
  reviewTargetItem: OrderItem | null = null;
  submittingReview = false;

  readonly reviewForm = this.fb.group({
    rating: [5, [Validators.required]],
    title: [''],
    comment: ['', [Validators.required, Validators.minLength(10)]]
  });

  constructor(
    private readonly route: ActivatedRoute,
    private readonly orderService: OrderService,
    private readonly reviewService: ReviewService,
    private readonly notifications: NotificationService,
    private readonly seoService: SeoService,
    private readonly settingsService: StoreSettingsService,
    private readonly fb: FormBuilder
  ) {}

  async ngOnInit(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loading = false;
      return;
    }

    try {
      this.order = await this.orderService.getOrderById(id);
      if (this.order) {
        this.seoService.setPageMeta({
          title: `Order ${this.order.order_number} — ${this.settingsService.current.store_name}`,
          description: 'View order details and studio fulfillment progress.'
        });
      }
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.loading = false;
    }
  }

  openReviewModal(item: OrderItem): void {
    this.reviewTargetItem = item;
    this.reviewForm.reset({ rating: 5, title: '', comment: '' });
  }

  async submitReview(): Promise<void> {
    if (!this.reviewTargetItem?.product_id || this.reviewForm.invalid) {
      this.reviewForm.markAllAsTouched();
      return;
    }
    this.submittingReview = true;
    try {
      await this.reviewService.submitVerifiedReview({
        productId: this.reviewTargetItem.product_id,
        rating: Number(this.reviewForm.controls.rating.value ?? 5),
        title: this.reviewForm.controls.title.value ?? '',
        comment: this.reviewForm.controls.comment.value ?? ''
      });
      this.notifications.success('Verified review submitted for studio approval!');
      this.reviewTargetItem = null;
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.submittingReview = false;
    }
  }
}
