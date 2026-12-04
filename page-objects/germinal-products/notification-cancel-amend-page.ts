import { type Locator, type Page } from '@playwright/test';
import { NotificationPage } from '@page-objects/shared/base-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsNotificationCancelAmendPage extends NotificationPage {
  constructor(page: Page) {
    super(page, 'cancel-amend');
  }

  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  get heading(): Locator {
    return this.page.getByRole('heading', {
      level: 1,
      name: 'Are you sure you want to cancel this amendment?',
    });
  }

  get confirm(): Locator {
    return this.page.getByRole('button', { name: 'Yes, cancel amendment' });
  }

  get goBack(): Locator {
    return this.page.getByRole('link', { name: 'Go back', exact: true });
  }
}
