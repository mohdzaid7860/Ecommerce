import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Order, OrderStatus, PaymentStatus } from '../../../core/models';
import { NotificationService } from '../../../core/services/notification.service';
import { OrderService } from '../../../core/services/order.service';

@Component({
  selector: 'app-admin-orders',
  templateUrl: './admin-orders.component.html'
})
export class AdminOrdersComponent implements OnInit {
  orders: Order[] = [];
  selectedOrder: Order | null = null;
  loading = true;
  saving = false;
  statusFilter: OrderStatus | 'ALL' = 'ALL';
  searchQuery = '';

  readonly orderStatuses: OrderStatus[] = [
    'Pending',
    'Confirmed',
    'Processing',
    'Shipped',
    'Out for Delivery',
    'Delivered',
    'Cancelled'
  ];

  readonly paymentStatuses: PaymentStatus[] = [
    'Unpaid',
    'Pending',
    'Paid',
    'Failed',
    'Refunded'
  ];

  readonly updateForm = this.fb.group({
    order_status: ['Pending' as OrderStatus, [Validators.required]],
    payment_status: ['Unpaid' as PaymentStatus, [Validators.required]],
    courier_name: [''],
    tracking_number: [''],
    transaction_reference: [''],
    admin_notes: [''],
    cancelled_reason: ['']
  });

  constructor(
    private readonly orderService: OrderService,
    private readonly notifications: NotificationService,
    private readonly fb: FormBuilder
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadOrders();
  }

  async loadOrders(): Promise<void> {
    this.loading = true;
    try {
      this.orders = await this.orderService.getAllOrdersAdmin({
        status: this.statusFilter,
        search: this.searchQuery
      });
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.loading = false;
    }
  }

  openOrder(order: Order): void {
    this.selectedOrder = order;
    this.updateForm.patchValue({
      order_status: order.order_status,
      payment_status: order.payment_status,
      courier_name: order.courier_name ?? '',
      tracking_number: order.tracking_number ?? '',
      transaction_reference: order.transaction_reference ?? '',
      admin_notes: order.admin_notes ?? '',
      cancelled_reason: order.cancelled_reason ?? ''
    });
  }

  async saveOrderUpdate(): Promise<void> {
    if (!this.selectedOrder || this.updateForm.invalid) {
      return;
    }
    const v = this.updateForm.getRawValue();
    if (
      v.payment_status === 'Paid' &&
      !v.transaction_reference?.trim() &&
      this.selectedOrder.payment_status !== 'Paid'
    ) {
      this.notifications.warning(
        'Enter a payment verification reference (e.g., Cash receipt or UPI ref) before marking Paid.'
      );
      return;
    }

    this.saving = true;
    try {
      const updated = await this.orderService.updateOrderAdmin(this.selectedOrder.id, {
        order_status: v.order_status ?? 'Pending',
        payment_status: v.payment_status ?? 'Unpaid',
        courier_name: v.courier_name || null,
        tracking_number: v.tracking_number || null,
        transaction_reference: v.transaction_reference || null,
        admin_notes: v.admin_notes || null,
        cancelled_reason: v.cancelled_reason || null
      });
      this.selectedOrder = updated;
      this.notifications.success(`Order ${updated.order_number} updated.`);
      await this.loadOrders();
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.saving = false;
    }
  }
}
