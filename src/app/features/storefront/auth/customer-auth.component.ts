import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { SeoService } from '../../../core/services/seo.service';
import { StoreSettingsService } from '../../../core/services/store-settings.service';

export type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

@Component({
  selector: 'app-customer-auth',
  templateUrl: './customer-auth.component.html'
})
export class CustomerAuthComponent implements OnInit {
  mode: AuthMode = 'login';
  submitting = false;
  infoBanner = '';
  returnUrl = '/account';

  readonly loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  readonly registerForm = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  readonly forgotForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  readonly resetForm = this.fb.group({
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  constructor(
    private readonly authService: AuthService,
    private readonly notifications: NotificationService,
    private readonly seoService: SeoService,
    private readonly settingsService: StoreSettingsService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.route.data.subscribe((data) => {
      const m = data['mode'] as AuthMode | undefined;
      if (m) {
        this.mode = m;
      }
      this.seoService.setPageMeta({
        title: `Account Access — ${this.settingsService.current.store_name}`,
        description: 'Sign in, register, or reset your studio collector account password.'
      });
    });

    this.route.queryParamMap.subscribe((params) => {
      const ret = params.get('returnUrl');
      if (ret) {
        this.returnUrl = ret;
      }
    });
  }

  async submitLogin(): Promise<void> {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    this.submitting = true;
    try {
      const { email, password } = this.loginForm.getRawValue();
      await this.authService.signIn(email ?? '', password ?? '');
      this.notifications.success('Welcome back!');
      await this.router.navigateByUrl(this.returnUrl);
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.submitting = false;
    }
  }

  async submitRegister(): Promise<void> {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }
    this.submitting = true;
    this.infoBanner = '';
    try {
      const { fullName, email, password } = this.registerForm.getRawValue();
      const res = await this.authService.signUp(
        fullName ?? '',
        email ?? '',
        password ?? ''
      );
      if (res.needsEmailConfirmation) {
        this.infoBanner =
          'Account created! Please check your email inbox and confirm your address before signing in.';
        this.notifications.info('Verification email sent.');
      } else {
        this.notifications.success('Account created and signed in!');
        await this.router.navigateByUrl(this.returnUrl);
      }
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.submitting = false;
    }
  }

  async submitForgot(): Promise<void> {
    if (this.forgotForm.invalid) {
      this.forgotForm.markAllAsTouched();
      return;
    }
    this.submitting = true;
    this.infoBanner = '';
    try {
      await this.authService.requestPasswordReset(
        this.forgotForm.controls.email.value ?? ''
      );
      this.infoBanner =
        'If an account exists for that email, a password reset link has been sent.';
      this.notifications.success('Password reset instructions sent.');
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.submitting = false;
    }
  }

  async submitReset(): Promise<void> {
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }
    this.submitting = true;
    try {
      await this.authService.updatePassword(
        this.resetForm.controls.password.value ?? ''
      );
      this.notifications.success('Password updated successfully.');
      await this.router.navigate(['/account']);
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.submitting = false;
    }
  }
}
