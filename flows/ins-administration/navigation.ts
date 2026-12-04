import { errors, type Locator } from '@playwright/test';
import type { InsAdministrationPages } from '@page-objects';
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

export class InsAdministrationNavigation {
  constructor(private readonly insAdministrationPages: InsAdministrationPages) {}

  async toAdminDashboard(): Promise<void> {
    await this.insAdministrationPages.dashboard.open();
  }

  async toAnimalNotifications(): Promise<void> {
    await this.toAdminDashboard();
    await this.insAdministrationPages.dashboard.btnAnimalNotifications.click();
  }

  async toPlantNotifications(): Promise<void> {
    await this.toAdminDashboard();
    await this.insAdministrationPages.dashboard.btnPlantNotifications.click();
  }

  async toOutboxEvents(referenceNumber?: string): Promise<void> {
    await this.toAdminDashboard();
    await this.insAdministrationPages.dashboard.btnOutboxEvents.click();
    if (referenceNumber) {
      await this.insAdministrationPages.outboxEvents.inputReferenceNumber.fill(referenceNumber);
      await this.insAdministrationPages.outboxEvents.btnSearch.click();
    }
  }

  async toDlqEvents(): Promise<void> {
    await this.toAdminDashboard();
    await this.insAdministrationPages.dashboard.btnDlqProcess.click();
  }

  async toDlqEventsListing(messageId: string): Promise<void> {
    await this.toDlqEvents();
    const { dlqEvents } = this.insAdministrationPages;
    const row = dlqEvents.rowContainingMessageId(messageId);
    const deadline = Date.now() + timeouts.medium;
    while (!(await isShownWithin(row, timeouts.short)) && Date.now() < deadline) {
      await dlqEvents.reload();
    }
  }
}
