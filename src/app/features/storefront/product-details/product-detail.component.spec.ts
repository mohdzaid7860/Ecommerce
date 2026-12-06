import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { Product } from '../../../core/models';
import { CartService } from '../../../core/services/cart.service';
import { ProductService } from '../../../core/services/product.service';
import { ReviewService } from '../../../core/services/review.service';
import { StoreSettingsService } from '../../../core/services/store-settings.service';
import { SharedModule } from '../../../shared/shared.module';
import { ProductDetailComponent } from './product-detail.component';

describe('ProductDetailComponent', () => {
  let fixture: ComponentFixture<ProductDetailComponent>;
  let component: ProductDetailComponent;

  const mockProduct: Product = {
    id: 'p1',
    category_id: 'c1',
    name: 'Nocturne Diptych',
    slug: 'nocturne-diptych',
    sku: 'AS-009',
    short_description: 'Silver ink',
    description: 'Archival pair of prints.',
    price_paise: 420000,
    discount_price_paise: null,
    stock_quantity: 6,
    status: 'published',
    is_featured: true,
    is_new_arrival: false,
    dimensions: 'A3',
    edition_info: 'Edition of 25',
    created_at: '',
    updated_at: '',
    images: [{ id: 'i1', product_id: 'p1', image_url: 'assets/demo/prod-09.svg', alt_text: 'Main', display_order: 0, is_primary: true }]
  };

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      declarations: [ProductDetailComponent],
      imports: [SharedModule, RouterTestingModule],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(new Map([['slug', 'nocturne-diptych']])) }
        },
        {
          provide: ProductService,
          useValue: {
            getProductBySlug: jasmine.createSpy('getProductBySlug').and.resolveTo(mockProduct),
            getRelatedProducts: jasmine.createSpy('getRelatedProducts').and.resolveTo([])
          }
        },
        {
          provide: ReviewService,
          useValue: {
            getApprovedReviewsForProduct: jasmine.createSpy('getApprovedReviewsForProduct').and.resolveTo([]),
            checkEligibility: jasmine.createSpy('checkEligibility').and.resolveTo(false)
          }
        },
        {
          provide: AuthService,
          useValue: {
            isAuthenticated$: of(false),
            currentUser: null,
            init: () => Promise.resolve()
          }
        },
        {
          provide: StoreSettingsService,
          useValue: { current: { store_name: 'ATELIER' } }
        },
        CartService
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('displays product details and adds selected quantity to cart', () => {
    const cart = TestBed.inject(CartService);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Nocturne Diptych');
    component.adjustQuantity(1);
    component.addToCart();
    expect(cart.totalQuantity).toBe(2);
  });
});
