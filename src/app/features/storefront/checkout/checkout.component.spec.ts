import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { AuthService } from '../../../core/auth/auth.service';
import { Product } from '../../../core/models';
import { CartService } from '../../../core/services/cart.service';
import { CheckoutService } from '../../../core/services/checkout.service';
import { CustomerService } from '../../../core/services/customer.service';
import { ShippingService } from '../../../core/services/shipping.service';
import { StoreSettingsService } from '../../../core/services/store-settings.service';
import { SharedModule } from '../../../shared/shared.module';
import { CheckoutComponent } from './checkout.component';

describe('CheckoutComponent', () => {
  let fixture: ComponentFixture<CheckoutComponent>;
  let component: CheckoutComponent;
  let placeOrderSpy: jasmine.Spy;

  const sampleProduct: Product = {
    id: 'p1',
    category_id: 'c1',
    name: 'Test Print',
    slug: 'test-print',
    sku: 'AS-101',
    short_description: '',
    description: '',
    price_paise: 150000,
    discount_price_paise: null,
    stock_quantity: 5,
    status: 'published',
    is_featured: false,
    is_new_arrival: false,
    dimensions: null,
    edition_info: null,
    created_at: '',
    updated_at: ''
  };

  beforeEach(async () => {
    localStorage.clear();
    placeOrderSpy = jasmine.createSpy('placeOrder').and.resolveTo({
      id: 'ord-99',
      order_number: 'AS-20261206-999999'
    });

    await TestBed.configureTestingModule({
      declarations: [CheckoutComponent],
      imports: [SharedModule, RouterTestingModule],
      providers: [
        CartService,
        {
          provide: AuthService,
          useValue: {
            currentUser: { id: 'u1', email: 'buyer@example.com' },
            currentProfile: { full_name: 'Buyer Name', email: 'buyer@example.com', phone: '9876543210' }
          }
        },
        {
          provide: CustomerService,
          useValue: {
            getMyAddresses: jasmine.createSpy('getMyAddresses').and.resolveTo([]),
            saveAddress: jasmine.createSpy('saveAddress').and.resolveTo({})
          }
        },
        {
          provide: CheckoutService,
          useValue: {
            generateIdempotencyKey: () => 'idem-test',
            validateCartStock: jasmine.createSpy('validateCartStock').and.resolveTo({ valid: true, issues: [], refreshedItems: [] }),
            placeOrder: placeOrderSpy
          }
        },
        {
          provide: ShippingService,
          useValue: {
            loadSettings: jasmine.createSpy('loadSettings').and.resolveTo({
              id: 1,
              default_charge_paise: 15000,
              free_shipping_enabled: true,
              free_shipping_threshold_paise: 250000,
              regional_rates: [],
              estimated_delivery_message: '3-5 days'
            }),
            calculateBackendShippingCharge: jasmine.createSpy('calculateBackendShippingCharge').and.resolveTo(15000)
          }
        },
        {
          provide: StoreSettingsService,
          useValue: {
            current: { store_name: 'ATELIER', cod_enabled: true, manual_payment_enabled: true },
            loadSettings: jasmine.createSpy('loadSettings').and.resolveTo({
              store_name: 'ATELIER',
              cod_enabled: true,
              manual_payment_enabled: true,
              manual_payment_instructions: 'Studio confirms via email'
            })
          }
        }
      ]
    }).compileComponents();

    const cart = TestBed.inject(CartService);
    cart.addProduct(sampleProduct, 1);

    fixture = TestBed.createComponent(CheckoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('calculates total with backend shipping and submits verified order', async () => {
    expect(component.subtotalPaise).toBe(150000);
    expect(component.shippingChargePaise).toBe(15000);
    expect(component.totalPaise).toBe(165000);

    component.checkoutForm.patchValue({
      shipping_address_line1: '22 Creative Ave',
      shipping_city: 'Mumbai',
      shipping_state: 'Maharashtra',
      shipping_postal_code: '400001'
    });

    await component.submitOrder();
    expect(placeOrderSpy).toHaveBeenCalled();
  });
});
