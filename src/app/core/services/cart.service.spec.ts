import { TestBed } from '@angular/core/testing';
import { Product } from '../models';
import { CartService } from './cart.service';

describe('CartService', () => {
  let service: CartService;

  const sampleProduct: Product = {
    id: 'p-1',
    category_id: 'c-1',
    name: 'Kinetic Study',
    slug: 'kinetic-study',
    sku: 'AS-001',
    short_description: 'Silkscreen',
    description: 'Description',
    price_paise: 340000,
    discount_price_paise: 295000,
    stock_quantity: 3,
    status: 'published',
    is_featured: true,
    is_new_arrival: true,
    dimensions: null,
    edition_info: null,
    created_at: '',
    updated_at: ''
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [CartService] });
    service = TestBed.inject(CartService);
  });

  it('adds items using integer paise discounted price and computes subtotal exactly', () => {
    service.addProduct(sampleProduct, 2);
    expect(service.totalQuantity).toBe(2);
    expect(service.subtotalPaise).toBe(590000);
  });

  it('prevents exceeding available product stock', () => {
    service.addProduct(sampleProduct, 2);
    expect(() => service.addProduct(sampleProduct, 2)).toThrowError(/Only 3 unit/);
  });

  it('removes item when quantity updated to 0', () => {
    service.addProduct(sampleProduct, 1);
    service.updateQuantity('p-1', 0);
    expect(service.items.length).toBe(0);
    expect(service.subtotalPaise).toBe(0);
  });
});
