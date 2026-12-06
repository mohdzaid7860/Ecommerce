import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild
} from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import gsap from 'gsap';
import { Product, ProductCategory, Review } from '../../../core/models';
import { CartService } from '../../../core/services/cart.service';
import { CategoryService } from '../../../core/services/category.service';
import { MotionService } from '../../../core/services/motion.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';
import { ReviewService } from '../../../core/services/review.service';
import { SeoService } from '../../../core/services/seo.service';
import { StoreSettingsService } from '../../../core/services/store-settings.service';
import { SupabaseService } from '../../../core/services/supabase.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('heroSection') heroSection!: ElementRef<HTMLElement>;
  @ViewChild('pageHost', { static: true }) pageHost!: ElementRef<HTMLElement>;

  featuredProducts: Product[] = [];
  newArrivals: Product[] = [];
  categories: ProductCategory[] = [];
  approvedReviews: Review[] = [];
  loading = true;
  newsletterSubmitting = false;
  newsletterSuccess = false;

  readonly newsletterForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  private gsapCtx: gsap.Context | null = null;

  constructor(
    readonly settingsService: StoreSettingsService,
    readonly supabaseService: SupabaseService,
    private readonly productService: ProductService,
    private readonly categoryService: CategoryService,
    private readonly reviewService: ReviewService,
    private readonly cartService: CartService,
    private readonly motionService: MotionService,
    private readonly notifications: NotificationService,
    private readonly seoService: SeoService,
    private readonly fb: FormBuilder
  ) {}

  async ngOnInit(): Promise<void> {
    const store = this.settingsService.current;
    this.seoService.setPageMeta({
      title: `${store.store_name} — ${store.tagline}`,
      description:
        'Curated limited-edition archival prints, kinetic objects, and creative studio artifacts.'
    });

    try {
      const [allPublished, cats, reviews] = await Promise.all([
        this.productService.getProducts(),
        this.categoryService.getCategories(),
        this.reviewService.getRecentApprovedReviews(6)
      ]);
      this.featuredProducts = allPublished.filter((p) => p.is_featured).slice(0, 4);
      if (this.featuredProducts.length === 0) {
        this.featuredProducts = allPublished.slice(0, 4);
      }
      this.newArrivals = allPublished.filter((p) => p.is_new_arrival).slice(0, 4);
      this.categories = cats;
      this.approvedReviews = reviews;
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.loading = false;
      setTimeout(() => {
        this.gsapCtx = this.motionService.animateScrollReveals(this.pageHost?.nativeElement);
      }, 60);
    }
  }

  ngAfterViewInit(): void {
    this.motionService.animateHero(this.heroSection?.nativeElement);
  }

  ngOnDestroy(): void {
    this.gsapCtx?.revert();
  }

  onAddToCart(product: Product): void {
    try {
      this.cartService.addProduct(product, 1);
      this.notifications.success(`Added "${product.name}" to your bag.`);
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    }
  }

  async submitNewsletter(): Promise<void> {
    if (this.newsletterForm.invalid || !this.supabaseService.isConfigured) {
      this.newsletterForm.markAllAsTouched();
      if (!this.supabaseService.isConfigured) {
        this.notifications.warning('Connect Supabase first to save newsletter signups.');
      }
      return;
    }

    this.newsletterSubmitting = true;
    try {
      const email = this.newsletterForm.controls.email.value ?? '';
      await this.settingsService.subscribeNewsletter(email);
      this.newsletterSuccess = true;
      this.newsletterForm.reset();
      this.notifications.success('Subscribed to studio edition releases.');
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.newsletterSubmitting = false;
    }
  }
}
