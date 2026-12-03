import { type Page } from '@playwright/test';
import { InsAdministrationAboutPage } from '@page-objects/ins-administration/about-page';
import { InsAdministrationDashboardPage } from '@page-objects/ins-administration/dashboard-page';
import { InsAdministrationDlqEventsPage } from '@page-objects/ins-administration/dlq-events-page';
import { InsAdministrationNotificationsPage } from '@page-objects/ins-administration/notifications-page';
import { InsAdministrationOutboxEventsPage } from '@page-objects/ins-administration/outbox-events-page';
import { InsAdministrationPlantNotificationsPage } from '@page-objects/ins-administration/plant-notifications-page';

export function createInsAdministrationPages(page: Page) {
  return {
    about: new InsAdministrationAboutPage(page),
    dashboard: new InsAdministrationDashboardPage(page),
    dlqEvents: new InsAdministrationDlqEventsPage(page),
    notifications: new InsAdministrationNotificationsPage(page),
    outboxEvents: new InsAdministrationOutboxEventsPage(page),
    plantNotifications: new InsAdministrationPlantNotificationsPage(page),
  };
}

export type InsAdministrationPages = ReturnType<typeof createInsAdministrationPages>;
