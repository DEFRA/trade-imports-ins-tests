import { errors, type Locator } from '@playwright/test';
import type { AdminPages, SharedPages } from '@page-objects';
import { timeouts } from '@config/timeouts';

const isShownWithin = async (target: Locator, timeout: number): Promise<boolean> => {
  try {
    await target.waitFor({ state: 'visible', timeout });
    return true;
  } catch (error) {
    if (error instanceof errors.TimeoutError) return false;
    throw error;
  }
};

export class AdminNavigation {
  constructor(
    private readonly adminPages: AdminPages,
    private readonly pages: SharedPages,
  ) {}

  /** Opens the session page with no session, signs in at the IDM stub, and waits to land back on it. */
  async toSessionPageSignedInAs(email: string): Promise<void> {
    await this.adminPages.session.open();
    await this.pages.idmStubSignIn.signInAs(email);
    await this.adminPages.session.heading.waitFor();
  }

  async toAdminDashboard(): Promise<void> {
    await this.adminPages.dashboard.open();
  }

  async toAnimalNotifications(): Promise<void> {
    await this.toAdminDashboard();
    await this.adminPages.dashboard.btnAnimalNotifications.click();
  }

  async toPlantNotifications(): Promise<void> {
    await this.toAdminDashboard();
    await this.adminPages.dashboard.btnPlantNotifications.click();
  }

  async toOutboxEvents(referenceNumber?: string): Promise<void> {
    await this.toAdminDashboard();
    await this.adminPages.dashboard.btnOutboxEvents.click();
    if (referenceNumber) {
      await this.adminPages.outboxEvents.inputReferenceNumber.fill(referenceNumber);
      await this.adminPages.outboxEvents.btnSearch.click();
    }
  }

  async toDlqEvents(): Promise<void> {
    await this.toAdminDashboard();
    await this.adminPages.dashboard.btnDlqProcess.click();
  }

  async toDlqEventsListing(messageId: string): Promise<void> {
    await this.toDlqEvents();
    const { dlqEvents } = this.adminPages;
    const row = dlqEvents.rowContainingMessageId(messageId);
    const deadline = Date.now() + timeouts.medium;
    while (!(await isShownWithin(row, timeouts.short)) && Date.now() < deadline) {
      await dlqEvents.reload();
    }
  }
}
