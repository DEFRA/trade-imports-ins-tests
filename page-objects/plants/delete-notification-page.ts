import { type Locator } from '@playwright/test';
import { PlantsNotificationPage } from '@page-objects/plants/notification-page';
import {
  deleteNotificationCancelLink,
  deleteNotificationConfirm,
  deleteNotificationHeading,
  deleteNotificationSentence,
  deleteNotificationSummaryRow,
  deleteNotificationWarning,
} from '@page-objects/shared/delete-notification';

export class PlantsDeleteNotificationPage extends PlantsNotificationPage {
  constructor(page: ConstructorParameters<typeof PlantsNotificationPage>[0]) {
    super(page, 'delete');
  }

  get heading(): Locator {
    return deleteNotificationHeading(this.page);
  }

  get sentence(): Locator {
    return deleteNotificationSentence(this.page);
  }

  get warning(): Locator {
    return deleteNotificationWarning(this.page);
  }

  get confirmDelete(): Locator {
    return deleteNotificationConfirm(this.page);
  }

  get cancelLink(): Locator {
    return deleteNotificationCancelLink(this.page);
  }

  summaryRow(key: string): Locator {
    return deleteNotificationSummaryRow(this.page, key);
  }
}
