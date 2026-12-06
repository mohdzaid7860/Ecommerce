import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { Product, Review } from '../../../core/models';
import { CartService } from '../../../core/services/cart.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';
import { ReviewService } from '../../../core/services/review.service';
import { SeoService } from '../../../core/services/seo.service';
import { StoreSettingsService } from '../../../core/services/store-settings.service';

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.component.html',
  styleUrls: ['./product-detail.component.scss']
})
export class ProductDetailComponent implements OnInit, OnDestroy {
  product: Product | null = null;
  relatedProducts: Product[] = [];
  reviews: Review[] = [];
  loading = true;
  notFound = false;

  selectedImageIndex = 0;
  zoomOrigin = '50% 50%';
  isZoomed = false;
  lightboxOpen = false;
  quantity = 1;

  canSubmitReview = false;
  submittingReview = false;
  reviewSubmitted = false;

  readonly reviewForm = this.fb.group({
    rating: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
    title: ['', [Validators.maxLength(120)]],
    comment: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(1200)]]
  });

  private readonly destroy$ = new Subject<void>();

  constructor(
    readonly authService: AuthService,
    private readonly route: ActivatedRoute,
    private readonly productService: ProductService,
    private readonly reviewService: ReviewService,
    private readonly cartService: CartService,
    private readonly notifications: NotificationService,
    private readonly seoService: SeoService,
    private readonly settingsService: StoreSettingsService,
    private readonly fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe(async (params) => {
      const slug = params.get('slug');
      if (slug) {
        await this.loadProduct(slug);
      }
    });
  }

  ngOnDestroy(): void {
    this.seoService.clearStructuredData();
    this.destroy$.next();
    this.destroy$.complete();
  }

  get activeImageUrl(): string {
    return (
      this.product?.images?.[this.selectedImageIndex]?.image_url ||
      'assets/demo/prod-01.svg'
    );
  }

  get averageRating(): number {
    if (this.reviews.length === 0) {
      return 0;
    }
    const sum = this.reviews.reduce((acc, r) => acc + r.rating, 0);
    return Number((sum / this.reviews.length).toFixed(1));
  }

  get hasDiscount(): boolean {
    return Boolean(
      this.product &&
        this.product.discount_price_paise !== null &&
        this.product.discount_price_paise < this.product.price_paise
    );
  }

  private async loadProduct(slug: string): Promise<void> {
    this.loading = true;
    this.notFound = false;
    this.selectedImageIndex = 0;
    this.quantity = 1;

    try {
      const product = await this.productService.getProductBySlug(slug);
      if (!product) {
        this.product = null;
        this.notFound = true;
        return;
      }

      this.product = product;
      const storeName = this.settingsService.current.store_name;
      this.seoService.setPageMeta({
        title: `${product.meta_title || product.name} — ${storeName}`,
        description:
          product.meta_description ||
          product.short_description ||
          product.description.slice(0, 155),
        image: product.images?.[0]?.image_url,
        type: 'product'
      });
      this.seoService.setProductStructuredData(product, storeName);

      const [related, reviews] = await Promise.all([
        this.productService.getRelatedProducts(product, 4),
        this.reviewService.getApprovedReviewsForProduct(product.id)
      ]);
      this.relatedProducts = related;
      this.reviews = reviews;

      await this.authService.init();
      const user = this.authService.currentUser;
      if (user) {
        this.canSubmitReview = await this.reviewService.checkEligibility(product.id, user.id);
      } else {
        this.canSubmitReview = false;
      }
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.loading = false;
    }
  }

  onMouseMoveZoom(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    this.zoomOrigin = `${x.toFixed(1)}% ${y.toFixed(1)}%`;
  }

  adjustQuantity(delta: number): void {
    if (!this.product) {
      return;
    }
    const next = this.quantity + delta;
    if (next >= 1 && next <= this.product.stock_quantity) {
      this.quantity = next;
    }
  }

  addToCart(): void {
    if (!this.product) {
      return;
    }
    try {
      this.cartService.addProduct(this.product, this.quantity);
      this.notifications.success(`Added ${this.quantity} × "${this.product.name}" to your bag.`);
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    }
  }

  onAddRelated(product: Product): void {
    try {
      this.cartService.addProduct(product, 1);
      this.notifications.success(`Added "${product.name}" to your bag.`);
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    }
  }

  async submitReview(): Promise<void> {
    if (!this.product || this.reviewForm.invalid) {
      this.reviewForm.markAllAsTouched();
      return;
    }
    this.submittingReview = true;
    try {
      await this.reviewService.submitVerifiedReview({
        productId: this.product.id,
        rating: Number(this.reviewForm.controls.rating.value ?? 5),
        title: this.reviewForm.controls.title.value ?? '',
        comment: this.reviewForm.controls.comment.value ?? ''
      });
      this.reviewSubmitted = true;
      this.reviewForm.reset({ rating: 5, title: '', comment: '' });
      this.notifications.success(
        'Review submitted! It will appear publicly once approved by the studio.'
      );
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.submittingReview = false;
    }
  }
}
