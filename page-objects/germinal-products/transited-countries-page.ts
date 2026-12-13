import { type Locator, type Page } from '@playwright/test';
import { NotificationPage } from '@page-objects/shared/base-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';
import { TypeAhead } from '@page-objects/shared/type-ahead';

export class GerminalProductsTransitedCountriesPage extends NotificationPage {
  public readonly country: TypeAhead;

  constructor(page: Page) {
    super(page, 'transit-countries');
    this.country = new TypeAhead(page, 'transitedCountry');
  }

  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  get heading(): Locator {
    return this.page.getByRole('heading', {
      level: 1,
      name: 'Which countries will the consignment travel through?',
    });
  }

  get addCountryButton(): Locator {
    return this.page.getByRole('button', { name: 'Add country', exact: true });
  }

  async addCountry(name: string): Promise<void> {
    await this.country.choose(name);
    await this.addCountryButton.click();
    await this.row(name).waitFor();
  }

  row(name: string): Locator {
    return this.page.getByRole('cell', { name, exact: true });
  }

  removeCountry(name: string): Locator {
    return this.page.getByRole('button', { name: `Remove ${name}` });
  }

  get addedCountries(): Locator {
    return this.page.getByRole('row').filter({ has: this.page.getByRole('button', { name: /^Remove / }) });
  }

  get addedCountryNames(): Locator {
    return this.addedCountries.locator('td:first-child');
  }

  get bodyParagraphs(): Locator {
    return this.page.getByRole('main').getByRole('paragraph');
  }

  get statusRegion(): Locator {
    return this.page.locator('#transit-countries-status');
  }
}
