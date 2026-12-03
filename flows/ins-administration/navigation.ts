import type { InsAdministrationPages } from '@page-objects';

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
}
