import { Component, OnInit } from '@angular/core';
import { AdminDashboardMetrics } from '../../../core/models';
import { AdminService } from '../../../core/services/admin.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html'
})
export class AdminDashboardComponent implements OnInit {
  metrics: AdminDashboardMetrics | null = null;
  loading = true;

  constructor(
    private readonly adminService: AdminService,
    private readonly notifications: NotificationService
  ) {}

  async ngOnInit(): Promise<void> {
    await this.refresh();
  }

  async refresh(): Promise<void> {
    this.loading = true;
    try {
      this.metrics = await this.adminService.getDashboardMetrics();
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.loading = false;
    }
  }

  getBarWidth(count: number): number {
    if (!this.metrics || this.metrics.totalOrders === 0) {
      return 0;
    }
    return Math.round((count / this.metrics.totalOrders) * 100);
  }
}
