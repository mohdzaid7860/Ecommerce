import { TestBed } from '@angular/core/testing';
import { CheckoutService } from './checkout.service';
import { SupabaseService } from './supabase.service';

describe('CheckoutService', () => {
  it('flags out-of-stock or unpublished items during stock validation', async () => {
    const mockSupabase = {
      isConfigured: true,
      client: {
        from: () => ({
          select: () => ({
            in: () =>
              Promise.resolve({
                data: [
                  {
                    id: 'p-1',
                    name: 'Print 01',
                    status: 'published',
                    stock_quantity: 1,
                    price_paise: 200000,
                    discount_price_paise: null
                  }
                ],
                error: null
              })
          })
        })
      }
    };

    TestBed.configureTestingModule({
      providers: [
        CheckoutService,
        { provide: SupabaseService, useValue: mockSupabase }
      ]
    });

    const service = TestBed.inject(CheckoutService);
    const res = await service.validateCartStock([
      {
        productId: 'p-1',
        slug: 'print-01',
        name: 'Print 01',
        sku: 'AS-1',
        imageUrl: '',
        unitPricePaise: 200000,
        regularPricePaise: 200000,
        maxStock: 5,
        quantity: 3
      }
    ]);

    expect(res.valid).toBeFalse();
    expect(res.issues[0]).toContain('Only 1 unit(s) remaining');
  });

  it('places verified order via atomic RPC create_verified_order', async () => {
    const rpcSpy = jasmine.createSpy('rpc').and.resolveTo({
      data: { id: 'ord-1', order_number: 'AS-20261206-ABC123', total_paise: 200000 },
      error: null
    });

    TestBed.configureTestingModule({
      providers: [
        CheckoutService,
        { provide: SupabaseService, useValue: { isConfigured: true, client: { rpc: rpcSpy } } }
      ]
    });

    const service = TestBed.inject(CheckoutService);
    const order = await service.placeOrder({
      items: [{ product_id: 'p-1', quantity: 1 }],
      customer_name: 'Test Collector',
      customer_email: 'test@example.com',
      customer_phone: '9876543210',
      shipping_address_line1: '10 Studio Lane',
      shipping_city: 'Mumbai',
      shipping_state: 'Maharashtra',
      shipping_postal_code: '400001',
      payment_method: 'cod',
      idempotency_key: 'idem-1'
    });

    expect(rpcSpy).toHaveBeenCalledWith('create_verified_order', jasmine.any(Object));
    expect(order.order_number).toBe('AS-20261206-ABC123');
  });
});
