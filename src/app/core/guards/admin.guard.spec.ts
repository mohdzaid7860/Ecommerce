import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { AuthService } from '../auth/auth.service';
import { AdminGuard } from './admin.guard';

describe('AdminGuard', () => {
  it('blocks unauthorized users and redirects to /admin/login', async () => {
    const authSpy = jasmine.createSpyObj<AuthService>('AuthService', ['verifyAdminAccess']);
    authSpy.verifyAdminAccess.and.resolveTo(false);

    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [AdminGuard, { provide: AuthService, useValue: authSpy }]
    });

    const guard = TestBed.inject(AdminGuard);
    const router = TestBed.inject(Router);
    const result = await guard.canActivate({} as never, { url: '/admin/orders' } as never);
    expect(router.serializeUrl(result as never)).toBe('/admin/login?returnUrl=%2Fadmin%2Forders');
  });

  it('allows verified admin users', async () => {
    const authSpy = jasmine.createSpyObj<AuthService>('AuthService', ['verifyAdminAccess']);
    authSpy.verifyAdminAccess.and.resolveTo(true);

    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [AdminGuard, { provide: AuthService, useValue: authSpy }]
    });

    const guard = TestBed.inject(AdminGuard);
    const result = await guard.canActivate({} as never, { url: '/admin/dashboard' } as never);
    expect(result).toBeTrue();
  });
});
