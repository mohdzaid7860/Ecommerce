import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NotificationService } from '../../../core/services/notification.service';
import { SeoService } from '../../../core/services/seo.service';
import { StoreSettingsService } from '../../../core/services/store-settings.service';
import { SupabaseService } from '../../../core/services/supabase.service';

export type InfoPageType =
  | 'about'
  | 'contact'
  | 'faq'
  | 'privacy'
  | 'terms'
  | 'shipping'
  | 'returns';

@Component({
  selector: 'app-info-pages',
  templateUrl: './info-pages.component.html'
})
export class InfoPagesComponent implements OnInit {
  pageType: InfoPageType = 'about';
  submittingContact = false;
  contactSubmitted = false;

  readonly faqs = [
    {
      q: 'Are prints signed and numbered?',
      a: 'PLACEHOLDER: Yes, limited archival editions include edition numbering and studio stamp details as noted on each product page.'
    },
    {
      q: 'How are orders shipped across India?',
      a: 'PLACEHOLDER: Prints ship in rigid protective archival tubes or flat-packed boards. Tracking numbers are added to your account once dispatched.'
    },
    {
      q: 'What payment methods are currently supported?',
      a: 'PLACEHOLDER: Depending on store settings, Cash on Delivery (COD) and Manual Studio Confirmation are available at checkout.'
    },
    {
      q: 'Can I request a studio commission or bulk print run?',
      a: 'PLACEHOLDER: Please reach out via the Contact page with project scope, dimensions, and timeline.'
    }
  ];

  readonly contactForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    subject: ['', [Validators.required, Validators.minLength(3)]],
    message: ['', [Validators.required, Validators.minLength(10)]]
  });

  constructor(
    readonly settingsService: StoreSettingsService,
    private readonly supabaseService: SupabaseService,
    private readonly notifications: NotificationService,
    private readonly seoService: SeoService,
    private readonly route: ActivatedRoute,
    private readonly fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.route.data.subscribe((data) => {
      const type = data['pageType'] as InfoPageType | undefined;
      if (type) {
        this.pageType = type;
      }
      this.seoService.setPageMeta({
        title: `${this.pageTitle} — ${this.settingsService.current.store_name}`,
        description: `Studio information and policies for ${this.settingsService.current.store_name}.`
      });
    });
  }

  get pageTitle(): string {
    const titles: Record<InfoPageType, string> = {
      about: 'About the Studio',
      contact: 'Contact & Commissions',
      faq: 'Frequently Asked Questions',
      privacy: 'Privacy Policy',
      terms: 'Terms & Conditions',
      shipping: 'Shipping Policy',
      returns: 'Return & Refund Policy'
    };
    return titles[this.pageType];
  }

  async submitContact(): Promise<void> {
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      return;
    }
    if (!this.supabaseService.isConfigured) {
      this.notifications.warning('Connect Supabase first to persist contact inquiries.');
      return;
    }

    this.submittingContact = true;
    try {
      const val = this.contactForm.getRawValue();
      await this.settingsService.submitContactMessage({
        name: val.name ?? '',
        email: val.email ?? '',
        subject: val.subject ?? '',
        message: val.message ?? ''
      });
      this.contactSubmitted = true;
      this.contactForm.reset();
      this.notifications.success('Message sent! The studio will respond shortly.');
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.submittingContact = false;
    }
  }
}
