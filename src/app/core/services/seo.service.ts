import { DOCUMENT } from '@angular/common';
import { Inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { Product } from '../models';

@Injectable({
  providedIn: 'root'
})
export class SeoService {
  private structuredDataEl: HTMLScriptElement | null = null;

  constructor(
    private readonly titleService: Title,
    private readonly metaService: Meta,
    @Inject(DOCUMENT) private readonly document: Document
  ) {}

  setPageMeta(options: {
    title: string;
    description: string;
    image?: string | null;
    type?: string;
  }): void {
    this.titleService.setTitle(options.title);
    this.metaService.updateTag({ name: 'description', content: options.description });
    this.metaService.updateTag({ property: 'og:title', content: options.title });
    this.metaService.updateTag({ property: 'og:description', content: options.description });
    this.metaService.updateTag({ property: 'og:type', content: options.type ?? 'website' });
    if (options.image) {
      this.metaService.updateTag({ property: 'og:image', content: options.image });
    }
  }

  setProductStructuredData(product: Product, brandName: string): void {
    this.clearStructuredData();
    const effectivePaise = product.discount_price_paise ?? product.price_paise;
    const priceInr = (effectivePaise / 100).toFixed(2);
    const images = (product.images ?? []).map((img) => img.image_url);

    const payload = {
      '@context': 'https://schema.org/',
      '@type': 'Product',
      name: product.name,
      sku: product.sku,
      description: product.short_description || product.description,
      image: images,
      brand: {
        '@type': 'Brand',
        name: brandName
      },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: priceInr,
        availability:
          product.stock_quantity > 0
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock'
      }
    };

    const script = this.document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify(payload);
    this.document.head.appendChild(script);
    this.structuredDataEl = script;
  }

  clearStructuredData(): void {
    if (this.structuredDataEl && this.structuredDataEl.parentNode) {
      this.structuredDataEl.parentNode.removeChild(this.structuredDataEl);
    }
    this.structuredDataEl = null;
  }
}
