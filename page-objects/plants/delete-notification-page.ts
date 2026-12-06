import { type Locator } from '@playwright/test';
import { PlantsNotificationPage } from '@page-objects/plants/notification-page';
import {
  deleteNotificationCancelLink,
  deleteNotificationConfirm,
  deleteNotificationHeading,
  deleteNotificationSentence,
  deleteNotificationWarning,
} from '@page-objects/plants/delete-notification';
import { rowByKey } from '@page-objects/shared/summary-list';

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
    return rowByKey(this.page.getByRole('main'), key);
  }
}
