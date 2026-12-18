import { type Locator } from '@playwright/test';
import { BasePage } from '@page-objects/shared/base-page';

export class InsAuthNextAccessRefusedPage extends BasePage {
  get heading(): Locator {
    return this.page.getByRole('heading', {
      level: 1,
      name: 'You cannot use this service for this organisation',
      exact: true,
    });
  }

  get btnChooseAnotherOrganisation(): Locator {
    return this.page.getByRole('button', { name: 'Choose another organisation', exact: true });
  }
}
