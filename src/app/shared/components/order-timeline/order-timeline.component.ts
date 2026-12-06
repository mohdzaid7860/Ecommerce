import { Component, Input } from '@angular/core';
import { ORDER_STATUS_STEPS, OrderStatus } from '../../../core/models';

@Component({
  selector: 'app-order-timeline',
  templateUrl: './order-timeline.component.html',
  styleUrls: ['./order-timeline.component.scss']
})
export class OrderTimelineComponent {
  @Input() currentStatus: OrderStatus = 'Pending';
  @Input() trackingNumber: string | null = null;
  @Input() courierName: string | null = null;
  @Input() cancelledReason: string | null = null;

  readonly steps = ORDER_STATUS_STEPS;

  get isCancelled(): boolean {
    return this.currentStatus === 'Cancelled';
  }

  get activeStepIndex(): number {
    return this.steps.indexOf(this.currentStatus);
  }

  isStepDone(index: number): boolean {
    if (this.isCancelled) {
      return false;
    }
    return index <= this.activeStepIndex;
  }
}
