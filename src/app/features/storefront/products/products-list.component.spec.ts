import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { Product } from '../../../core/models';
import { CartService } from '../../../core/services/cart.service';
import { CategoryService } from '../../../core/services/category.service';
import { ProductService } from '../../../core/services/product.service';
import { StoreSettingsService } from '../../../core/services/store-settings.service';
import { SharedModule } from '../../../shared/shared.module';
import { ProductsListComponent } from './products-list.component';

describe('ProductsListComponent', () => {
  let fixture: ComponentFixture<ProductsListComponent>;
  let component: ProductsListComponent;

  const mockProducts: Product[] = [
    {
      id: 'p1',
      category_id: 'c1',
      name: 'Edition Alpha',
      slug: 'edition-alpha',
      sku: 'AS-001',
      short_description: 'Silkscreen print',
      description: 'Full description',
      price_paise: 250000,
      discount_price_paise: 210000,
      stock_quantity: 5,
      status: 'published',
      is_featured: true,
      is_new_arrival: true,
      dimensions: '50x70',
      edition_info: 'Ed. 50',
      created_at: '',
      updated_at: '',
      images: []
    }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ProductsListComponent],
      imports: [SharedModule, RouterTestingModule],
      providers: [
        {
          provide: ProductService,
          useValue: { getProducts: jasmine.createSpy('getProducts').and.resolveTo(mockProducts) }
        },
        {
          provide: CategoryService,
          useValue: { getCategories: jasmine.createSpy('getCategories').and.resolveTo([]) }
        },
        {
          provide: StoreSettingsService,
          useValue: { current: { store_name: 'ATELIER' } }
        },
        CartService
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductsListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('renders products returned from ProductService', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(component.products.length).toBe(1);
    expect(compiled.textContent).toContain('Edition Alpha');
    expect(compiled.textContent).toContain('AS-001');
  });
});
