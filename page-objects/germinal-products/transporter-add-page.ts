import { type Locator, type Page } from '@playwright/test';
import { NotificationPage } from '@page-objects/shared/base-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsTransporterAddPage extends NotificationPage {
  constructor(page: Page) {
    super(page, 'transporters/add');
  }

  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'Choose a transporter type' });
  }

  get warning(): Locator {
    return this.page.getByText('Check the transporter list before adding new transporters to avoid duplicates.');
  }

  get continueButton(): Locator {
    return this.page.getByRole('button', { name: 'Continue', exact: true });
  }

  transporterType(name: 'Commercial' | 'Private'): Locator {
    const RADIO_LABEL_BY_TYPE = {
      Commercial: 'Commercial',
      Private: 'Private transporter',
    } as const;
    return this.page.getByRole('radio', {
      name: RADIO_LABEL_BY_TYPE[name],
      exact: true,
    });
  }
}
