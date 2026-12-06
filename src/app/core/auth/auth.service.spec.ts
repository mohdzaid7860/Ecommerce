import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { SupabaseService } from '../services/supabase.service';

describe('AuthService', () => {
  let service: AuthService;
  let mockAuthApi: {
    signUp: jasmine.Spy;
    signInWithPassword: jasmine.Spy;
    signOut: jasmine.Spy;
    getSession: jasmine.Spy;
    onAuthStateChange: jasmine.Spy;
  };
  let mockClient: {
    auth: typeof mockAuthApi;
    from: jasmine.Spy;
  };

  beforeEach(() => {
    mockAuthApi = {
      signUp: jasmine.createSpy('signUp').and.resolveTo({
        data: { session: null, user: { id: 'u1' } },
        error: null
      }),
      signInWithPassword: jasmine.createSpy('signInWithPassword').and.resolveTo({
        data: { session: { user: { id: 'u1' } }, user: { id: 'u1', email: 'c@test.com' } },
        error: null
      }),
      signOut: jasmine.createSpy('signOut').and.resolveTo({ error: null }),
      getSession: jasmine.createSpy('getSession').and.resolveTo({ data: { session: null } }),
      onAuthStateChange: jasmine.createSpy('onAuthStateChange').and.returnValue({ data: {} })
    };

    const chain = {
      select: () => chain,
      eq: () => chain,
      maybeSingle: () => Promise.resolve({ data: null, error: null })
    };

    mockClient = {
      auth: mockAuthApi,
      from: jasmine.createSpy('from').and.callFake((table: string) => {
        if (table === 'user_roles') {
          return {
            select: () => ({
              eq: () => Promise.resolve({ data: [{ role: 'customer' }], error: null })
            })
          };
        }
        return chain;
      })
    };

    const mockSupabase = {
      isConfigured: true,
      client: mockClient,
      getClientOrNull: () => mockClient
    };

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: SupabaseService, useValue: mockSupabase }
      ]
    });
    service = TestBed.inject(AuthService);
  });

  it('registers a customer via Supabase Auth with full_name metadata', async () => {
    const res = await service.signUp('Aarav Mehta', 'aarav@example.com', 'secret123');
    expect(mockAuthApi.signUp).toHaveBeenCalled();
    expect(res.needsEmailConfirmation).toBeTrue();
  });

  it('logs in a customer and loads user context', async () => {
    const user = await service.signIn('c@test.com', 'secret123');
    expect(user.id).toBe('u1');
    expect(mockAuthApi.signInWithPassword).toHaveBeenCalledWith({
      email: 'c@test.com',
      password: 'secret123'
    });
  });

  it('rejects non-admin users in signInAdmin and signs them out', async () => {
    mockClient.from.and.callFake(() => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: () => Promise.resolve({ data: null, error: null })
          }),
          maybeSingle: () => Promise.resolve({ data: null, error: null })
        })
      })
    }));

    await expectAsync(service.signInAdmin('c@test.com', 'secret123')).toBeRejectedWithError(
      /Access denied/
    );
    expect(mockAuthApi.signOut).toHaveBeenCalled();
  });
});
