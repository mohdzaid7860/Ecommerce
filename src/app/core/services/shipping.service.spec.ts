import { TestBed } from '@angular/core/testing';
import { ShippingService } from './shipping.service';
import { SupabaseService } from './supabase.service';

describe('ShippingService', () => {
  it('calls backend RPC calculate_shipping_charge when Supabase is configured', async () => {
    const rpcSpy = jasmine.createSpy('rpc').and.resolveTo({ data: 12000, error: null });
    const mockSupabase = {
      isConfigured: true,
      client: { rpc: rpcSpy }
    };

    TestBed.configureTestingModule({
      providers: [
        ShippingService,
        { provide: SupabaseService, useValue: mockSupabase }
      ]
    });

    const service = TestBed.inject(ShippingService);
    const fee = await service.calculateBackendShippingCharge(180000, 'Maharashtra');
    expect(rpcSpy).toHaveBeenCalledWith('calculate_shipping_charge', {
      p_subtotal_paise: 180000,
      p_state: 'Maharashtra'
    });
    expect(fee).toBe(12000);
  });

  it('applies free shipping threshold when subtotal meets threshold in fallback estimator', () => {
    TestBed.configureTestingModule({
      providers: [
        ShippingService,
        { provide: SupabaseService, useValue: { isConfigured: false } }
      ]
    });
    const service = TestBed.inject(ShippingService);
    expect(service.estimateLocalShippingCharge(250000, 'Delhi')).toBe(0);
    expect(service.estimateLocalShippingCharge(100000, 'Delhi')).toBe(15000);
  });
});
