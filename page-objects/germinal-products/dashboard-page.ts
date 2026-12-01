import type { Locator } from '@playwright/test';
import { AnimalsDashboardPage } from '@page-objects/animals/dashboard-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsDashboardPage extends AnimalsDashboardPage {
  override readonly expectedUrl: SetBase = SET_BASES.germinalProducts;

  get introduction(): Locator {
    return this.page.getByText('Use this service to tell the authorities about germinal products you are importing.', { exact: false });
  }
}
