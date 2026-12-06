import { TestBed } from '@angular/core/testing';
import { OrderService } from './order.service';
import { ReviewService } from './review.service';
import { SupabaseService } from './supabase.service';

describe('OrderService & ReviewService & Customer Isolation', () => {
  it('filters customer orders strictly by authenticated user_id', async () => {
    const eqSpy = jasmine.createSpy('eq').and.returnValue({
      order: () => Promise.resolve({ data: [{ id: 'o1', user_id: 'user-A' }], error: null })
    });
    const mockSupabase = {
      isConfigured: true,
      client: {
        from: () => ({
          select: () => ({ eq: eqSpy })
        })
      }
    };

    TestBed.configureTestingModule({
      providers: [OrderService, { provide: SupabaseService, useValue: mockSupabase }]
    });

    const service = TestBed.inject(OrderService);
    const orders = await service.getMyOrders('user-A');
    expect(eqSpy).toHaveBeenCalledWith('user_id', 'user-A');
    expect(orders.length).toBe(1);
  });

  it('calls admin_update_order RPC when updating order status', async () => {
    const rpcSpy = jasmine.createSpy('rpc').and.resolveTo({
      data: { id: 'o1', order_status: 'Shipped' },
      error: null
    });
    const mockSupabase = {
      isConfigured: true,
      client: {
        rpc: rpcSpy,
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: () =>
                Promise.resolve({ data: { id: 'o1', order_status: 'Shipped' }, error: null })
            })
          })
        })
      }
    };

    TestBed.configureTestingModule({
      providers: [OrderService, { provide: SupabaseService, useValue: mockSupabase }]
    });

    const service = TestBed.inject(OrderService);
    const updated = await service.updateOrderAdmin('o1', {
      order_status: 'Shipped',
      courier_name: 'BlueDart',
      tracking_number: 'BD12345'
    });

    expect(rpcSpy).toHaveBeenCalledWith(
      'admin_update_order',
      jasmine.objectContaining({
        p_order_id: 'o1',
        p_order_status: 'Shipped',
        p_courier_name: 'BlueDart',
        p_tracking_number: 'BD12345'
      })
    );
    expect(updated.order_status).toBe('Shipped');
  });

  it('submits verified purchase reviews through submit_verified_review RPC', async () => {
    const rpcSpy = jasmine.createSpy('rpc').and.resolveTo({
      data: { id: 'r1', status: 'pending', is_verified_purchase: true },
      error: null
    });

    TestBed.configureTestingModule({
      providers: [
        ReviewService,
        { provide: SupabaseService, useValue: { isConfigured: true, client: { rpc: rpcSpy } } }
      ]
    });

    const service = TestBed.inject(ReviewService);
    const review = await service.submitVerifiedReview({
      productId: 'p1',
      rating: 5,
      title: 'Superb print',
      comment: 'Museum-grade paper quality and safe packaging.'
    });

    expect(rpcSpy).toHaveBeenCalledWith('submit_verified_review', jasmine.any(Object));
    expect(review.is_verified_purchase).toBeTrue();
    expect(review.status).toBe('pending');
  });
});
