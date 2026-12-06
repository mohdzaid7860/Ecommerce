import { Component } from '@angular/core';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-toast-container',
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="true">
      <div
        *ngFor="let toast of notifications.toasts$ | async"
        class="atelier-toast"
        [ngClass]="'atelier-toast--' + toast.type"
        role="alert"
      >
        <i
          class="bi"
          [ngClass]="{
            'bi-check-circle-fill': toast.type === 'success',
            'bi-exclamation-triangle-fill': toast.type === 'error' || toast.type === 'warning',
            'bi-info-circle-fill': toast.type === 'info'
          }"
        ></i>
        <span class="flex-grow-1 small fw-medium">{{ toast.message }}</span>
        <button
          type="button"
          class="btn-close btn-close-white btn-sm"
          aria-label="Close notification"
          (click)="notifications.dismiss(toast.id)"
        ></button>
      </div>
    </div>
  `,
  styles: [
    `
      .toast-stack {
        position: fixed;
        right: 1.25rem;
        bottom: 1.25rem;
        z-index: 2100;
        display: flex;
        flex-direction: column;
        gap: 0.65rem;
        max-width: min(380px, calc(100vw - 2rem));
      }
      .atelier-toast {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        padding: 0.85rem 1rem;
        border-radius: 12px;
        color: #fff;
        background: #141418;
        box-shadow: 0 18px 36px -12px rgba(0, 0, 0, 0.35);
      }
      .atelier-toast--success {
        background: #1a5b3d;
      }
      .atelier-toast--error {
        background: #9f2521;
      }
      .atelier-toast--warning {
        background: #9a5d00;
      }
    `
  ]
})
export class ToastContainerComponent {
  constructor(readonly notifications: NotificationService) {}
}
