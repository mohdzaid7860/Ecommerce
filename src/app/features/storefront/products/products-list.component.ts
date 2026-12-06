import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';
import { Product, ProductCategory, ProductFilter } from '../../../core/models';
import { CartService } from '../../../core/services/cart.service';
import { CategoryService } from '../../../core/services/category.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';
import { SeoService } from '../../../core/services/seo.service';
import { StoreSettingsService } from '../../../core/services/store-settings.service';

@Component({
  selector: 'app-products-list',
  templateUrl: './products-list.component.html',
  styleUrls: ['./products-list.component.scss']
})
export class ProductsListComponent implements OnInit, OnDestroy {
  products: Product[] = [];
  categories: ProductCategory[] = [];
  loading = true;
  errorMessage = '';

  selectedCategory = 'all';
  sortBy: NonNullable<ProductFilter['sortBy']> = 'newest';
  searchTerm = '';

  private readonly searchInput$ = new Subject<string>();
  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly productService: ProductService,
    private readonly categoryService: CategoryService,
    private readonly cartService: CartService,
    private readonly notifications: NotificationService,
    private readonly seoService: SeoService,
    private readonly settingsService: StoreSettingsService,
    private readonly route: ActivatedRoute,
    private readonly router: Router
  ) {}

  async ngOnInit(): Promise<void> {
    this.seoService.setPageMeta({
      title: `Shop Editions — ${this.settingsService.current.store_name}`,
      description: 'Browse all published prints, motion objects, and studio editions.'
    });

    this.searchInput$
      .pipe(debounceTime(280), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((term) => {
        this.searchTerm = term;
        this.loadProducts();
      });

    this.route.queryParamMap.pipe(takeUntil(this.destroy$)).subscribe(async (params) => {
      this.selectedCategory = params.get('category') || 'all';
      const sortParam = params.get('sort');
      if (
        sortParam === 'newest' ||
        sortParam === 'price_asc' ||
        sortParam === 'price_desc' ||
        sortParam === 'name_asc'
      ) {
        this.sortBy = sortParam;
      }
      await this.loadInitialData();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private async loadInitialData(): Promise<void> {
    this.loading = true;
    this.errorMessage = '';
    try {
      const [cats] = await Promise.all([
        this.categoryService.getCategories(),
        this.loadProducts()
      ]);
      this.categories = cats;
    } catch (err) {
      this.errorMessage = this.notifications.extractErrorMessage(err);
    } finally {
      this.loading = false;
    }
  }

  async loadProducts(): Promise<void> {
    this.loading = true;
    this.errorMessage = '';
    try {
      this.products = await this.productService.getProducts({
        categorySlug: this.selectedCategory,
        sortBy: this.sortBy,
        search: this.searchTerm
      });
    } catch (err) {
      this.errorMessage = this.notifications.extractErrorMessage(err);
    } finally {
      this.loading = false;
    }
  }

  selectCategory(slug: string): void {
    this.selectedCategory = slug;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { category: slug === 'all' ? null : slug },
      queryParamsHandling: 'merge'
    });
  }

  onSearchChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchInput$.next(value);
  }

  onSortChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as NonNullable<
      ProductFilter['sortBy']
    >;
    this.sortBy = value;
    this.loadProducts();
  }

  clearFilters(): void {
    this.selectedCategory = 'all';
    this.searchTerm = '';
    this.sortBy = 'newest';
    this.router.navigate(['/shop']);
  }

  onAddToCart(product: Product): void {
    try {
      this.cartService.addProduct(product, 1);
      this.notifications.success(`Added "${product.name}" to your bag.`);
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    }
  }
}
