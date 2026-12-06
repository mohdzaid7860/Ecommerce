import { Component, OnInit } from '@angular/core';
import { CustomerSummary, Order } from '../../../core/models';
import { CustomerService } from '../../../core/services/customer.service';
import { NotificationService } from '../../../core/services/notification.service';
import { OrderService } from '../../../core/services/order.service';

@Component({
  selector: 'app-admin-customers',
  templateUrl: './admin-customers.component.html'
})
export class AdminCustomersComponent implements OnInit {
  customers: CustomerSummary[] = [];
  selectedCustomer: CustomerSummary | null = null;
  customerOrders: Order[] = [];
  loading = true;
  loadingOrders = false;
  searchQuery = '';

  constructor(
    private readonly customerService: CustomerService,
    private readonly orderService: OrderService,
    private readonly notifications: NotificationService
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadCustomers();
  }

  async loadCustomers(): Promise<void> {
    this.loading = true;
    try {
      this.customers = await this.customerService.getCustomersAdmin(this.searchQuery);
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.loading = false;
    }
  }

  async inspectCustomer(customer: CustomerSummary): Promise<void> {
    this.selectedCustomer = customer;
    this.loadingOrders = true;
    try {
      this.customerOrders = await this.orderService.getMyOrders(customer.profile.id);
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.loadingOrders = false;
    }
  }
}
