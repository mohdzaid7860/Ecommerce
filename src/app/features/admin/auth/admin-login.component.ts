import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { SeoService } from '../../../core/services/seo.service';

@Component({
  selector: 'app-admin-login',
  templateUrl: './admin-login.component.html'
})
export class AdminLoginComponent implements OnInit {
  submitting = false;
  errorMessage = '';
  returnUrl = '/admin/dashboard';

  readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  constructor(
    private readonly authService: AuthService,
    private readonly notifications: NotificationService,
    private readonly seoService: SeoService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly fb: FormBuilder
  ) {}

  async ngOnInit(): Promise<void> {
    this.seoService.setPageMeta({
      title: 'Studio Admin Sign In',
      description: 'Restricted administrator login.'
    });

    const ret = this.route.snapshot.queryParamMap.get('returnUrl');
    if (ret) {
      this.returnUrl = ret;
    }

    const isAdmin = await this.authService.verifyAdminAccess();
    if (isAdmin) {
      await this.router.navigateByUrl(this.returnUrl);
    }
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    try {
      const { email, password } = this.form.getRawValue();
      await this.authService.signInAdmin(email ?? '', password ?? '');
      this.notifications.success('Signed in to Studio Admin.');
      await this.router.navigateByUrl(this.returnUrl);
    } catch (err) {
      this.errorMessage = this.notifications.extractErrorMessage(err);
    } finally {
      this.submitting = false;
    }
  }
}
