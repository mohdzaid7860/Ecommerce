import { Injectable } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivate,
  CanActivateChild,
  Router,
  RouterStateSnapshot,
  UrlTree
} from '@angular/router';
import { AuthService } from '../auth/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate, CanActivateChild {
  constructor(
    private readonly authService: AuthService,
    private readonly router: Router
  ) {}

  async canActivate(
    _route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Promise<boolean | UrlTree> {
    return this.checkAdmin(state.url);
  }

  async canActivateChild(
    _childRoute: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Promise<boolean | UrlTree> {
    return this.checkAdmin(state.url);
  }

  private async checkAdmin(returnUrl: string): Promise<boolean | UrlTree> {
    const isAdmin = await this.authService.verifyAdminAccess();
    if (isAdmin) {
      return true;
    }
    return this.router.createUrlTree(['/admin/login'], {
      queryParams: { returnUrl }
    });
  }
}
