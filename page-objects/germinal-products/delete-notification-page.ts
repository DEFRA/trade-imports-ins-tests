import { type Locator, type Page } from '@playwright/test';
import { NotificationPage } from '@page-objects/shared/base-page';
import {
  deleteNotificationCancelLink,
  deleteNotificationConfirm,
  deleteNotificationHeading,
  deleteNotificationSentence,
  deleteNotificationWarning,
} from '@page-objects/germinal-products/delete-notification';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';
import { rowByKey } from '@page-objects/shared/summary-list';

export class GerminalProductsDeleteNotificationPage extends NotificationPage {
  constructor(page: Page) {
    super(page, 'delete');
  }

  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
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
