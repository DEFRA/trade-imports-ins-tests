import { type Locator, type Page } from '@playwright/test';
import { GERMINAL_AMEND } from '@domain/germinal-products/constants/germinal-products-pages';
import { NotificationPage } from '@page-objects/shared/base-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';
import { rowByKey } from '@page-objects/shared/summary-list';

export class GerminalProductsNotificationAmendPage extends NotificationPage {
  constructor(page: Page) {
    super(page, 'amend');
  }

  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: GERMINAL_AMEND.heading });
  }

  get sentence(): Locator {
    return this.page.getByText(GERMINAL_AMEND.sentence, { exact: true });
  }

  get confirmAmend(): Locator {
    return this.page.getByRole('button', { name: GERMINAL_AMEND.confirmButton, exact: true });
  }

  get cancelLink(): Locator {
    return this.page.getByRole('link', { name: GERMINAL_AMEND.cancelLink, exact: true });
  }

  summaryRow(key: string): Locator {
    return rowByKey(this.page.getByRole('main'), key);
  }
}
