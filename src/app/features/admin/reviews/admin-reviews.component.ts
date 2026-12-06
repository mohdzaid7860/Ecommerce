import { Component, OnInit } from '@angular/core';
import { Review } from '../../../core/models';
import { NotificationService } from '../../../core/services/notification.service';
import { ReviewService } from '../../../core/services/review.service';

@Component({
  selector: 'app-admin-reviews',
  templateUrl: './admin-reviews.component.html'
})
export class AdminReviewsComponent implements OnInit {
  reviews: Review[] = [];
  filter: 'all' | 'pending' | 'approved' | 'rejected' = 'all';
  loading = true;

  constructor(
    private readonly reviewService: ReviewService,
    private readonly notifications: NotificationService
  ) {}

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    this.loading = true;
    try {
      this.reviews = await this.reviewService.getAllReviewsAdmin(this.filter);
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.loading = false;
    }
  }

  async setStatus(review: Review, status: 'approved' | 'rejected'): Promise<void> {
    try {
      await this.reviewService.updateReviewStatus(review.id, status);
      this.notifications.success(`Review marked ${status}.`);
      await this.load();
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    }
  }

  async deleteReview(review: Review): Promise<void> {
    if (!confirm('Delete this review permanently?')) {
      return;
    }
    try {
      await this.reviewService.deleteReview(review.id);
      this.notifications.success('Review deleted.');
      await this.load();
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    }
  }
}
