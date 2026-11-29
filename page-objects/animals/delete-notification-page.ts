import { type Locator, type Page } from '@playwright/test';
import { NotificationPage } from '@page-objects/shared/base-page';
import {
  deleteNotificationCancelLink,
  deleteNotificationConfirm,
  deleteNotificationHeading,
  deleteNotificationSentence,
  deleteNotificationSummaryRow,
  deleteNotificationWarning,
} from '@page-objects/shared/delete-notification';

export class AnimalsDeleteNotificationPage extends NotificationPage {
  constructor(page: Page) {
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
