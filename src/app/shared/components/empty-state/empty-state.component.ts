import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  template: `
    <div class="surface-panel text-center py-5 px-4">
      <div class="mb-3 d-flex justify-content-center">
        <app-lottie-player [path]="lottiePath" [size]="96"></app-lottie-player>
      </div>
      <h3 class="h4 font-display fw-bold mb-2">{{ title }}</h3>
      <p class="text-secondary mx-auto mb-4" style="max-width: 440px">{{ description }}</p>
      <a *ngIf="ctaRoute && ctaLabel" [routerLink]="ctaRoute" class="btn-atelier">
        {{ ctaLabel }}
      </a>
    </div>
  `
})
export class EmptyStateComponent {
  @Input() title = 'Nothing here yet';
  @Input() description = '';
  @Input() ctaLabel = '';
  @Input() ctaRoute: string | unknown[] | null = null;
  @Input() lottiePath = 'assets/lottie/empty-bag.json';
}
