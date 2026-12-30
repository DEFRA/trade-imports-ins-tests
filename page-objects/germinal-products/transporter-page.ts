import { type Locator, type Page } from '@playwright/test';
import { NotificationPage } from '@page-objects/shared/base-page';
import { pickerSearchBox, pickerSearchButton } from '@page-objects/germinal-products/address-picker-results';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsTransporterPage extends NotificationPage {
  protected override nextPageLinkName = 'Next';

  protected override previousPageLinkName = 'Previous';

  constructor(page: Page) {
    super(page, 'transporters');
  }

  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'Transporter details' });
  }

  get resultsHeading(): Locator {
    return this.page.getByRole('heading', { level: 2, name: 'Select a transporter' });
  }

  get resultsGroup(): Locator {
    return this.page.getByRole('group', { name: 'Select a transporter' });
  }

  transporter(name: string): Locator {
    return this.page.getByRole('radio', { name: `Select ${name}`, exact: true });
  }

  rowFor(name: string): Locator {
    return this.page.getByRole('row').filter({ has: this.page.getByRole('cell', { name, exact: true }) });
  }

  approvalNumberCell(name: string): Locator {
    return this.rowFor(name).getByRole('cell').nth(3);
  }

  viewDetailsLink(name: string): Locator {
    return this.rowFor(name).getByRole('link', { name: `View details ${name}`, exact: true });
  }

  get searchBox(): Locator {
    return pickerSearchBox(this.page);
  }

  get searchButton(): Locator {
    return pickerSearchButton(this.page);
  }

  get listedTransporters(): Locator {
    return this.page.getByRole('row').filter({ has: this.page.getByRole('radio') });
  }

  /** The name each listed row shows, in the order the rows are shown. */
  get listedTransporterNames(): Locator {
    return this.listedTransporters.locator('td:nth-child(2)');
  }

  async chooseTransporter(name: string): Promise<void> {
    await this.searchBox.fill(name);
    await this.transporter(name).check();
  }

  get addTransporter(): Locator {
    return this.page.getByRole('button', { name: 'Add a transporter' });
  }
}
