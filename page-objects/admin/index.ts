import { type Page } from '@playwright/test';
import { AdminAboutPage } from '@page-objects/admin/about-page';
import { AdminDashboardPage } from '@page-objects/admin/dashboard-page';
import { AdminDlqEventsPage } from '@page-objects/admin/dlq-events-page';
import { AdminNotificationsPage } from '@page-objects/admin/notifications-page';
import { AdminOutboxEventsPage } from '@page-objects/admin/outbox-events-page';
import { AdminPlantNotificationsPage } from '@page-objects/admin/plant-notifications-page';
import { AdminSessionPage } from '@page-objects/admin/session-page';

export function createAdminPages(page: Page) {
  return {
    about: new AdminAboutPage(page),
    dashboard: new AdminDashboardPage(page),
    dlqEvents: new AdminDlqEventsPage(page),
    notifications: new AdminNotificationsPage(page),
    outboxEvents: new AdminOutboxEventsPage(page),
    plantNotifications: new AdminPlantNotificationsPage(page),
    session: new AdminSessionPage(page),
  };
}

export type AdminPages = ReturnType<typeof createAdminPages>;
