import { type Locator } from '@playwright/test';
import { speciesLabel, type CommodityLine } from '@domain/animals/constants/commodity-lines';
import { GERMINAL_COMMODITY_DETAILS } from '@domain/animals/constants/germinal-products-pages';
import { SelectedCommoditiesTable } from '@page-objects/animals/selected-commodities-table';
import { NotificationPage } from '@page-objects/shared/base-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsConsignmentDetailsPage extends NotificationPage {
  readonly selectedCommodities = new SelectedCommoditiesTable(this.page);

  constructor(page: ConstructorParameters<typeof NotificationPage>[0]) {
    super(page, 'consignment-details');
  }

  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: GERMINAL_COMMODITY_DETAILS.heading });
  }

  get caption(): Locator {
    return this.page.getByText(GERMINAL_COMMODITY_DETAILS.caption, { exact: true });
  }

  get textFields(): Locator {
    return this.page.getByRole('textbox');
  }

  get weightSuffixes(): Locator {
    return this.page.locator('.govuk-input__suffix', { hasText: GERMINAL_COMMODITY_DETAILS.weightSuffix });
  }

  inlineError(message: string): Locator {
    return this.page.locator('.govuk-error-message', { hasText: message });
  }

  get quantities(): Locator {
    return this.page.getByLabel(GERMINAL_COMMODITY_DETAILS.quantityLabel, { exact: true });
  }

  get packages(): Locator {
    return this.page.getByLabel(GERMINAL_COMMODITY_DETAILS.packagesLabel, { exact: true });
  }

  get weights(): Locator {
    return this.page.getByLabel(GERMINAL_COMMODITY_DETAILS.weightLabel, { exact: true });
  }

  get temperatureGroup(): Locator {
    return this.page.getByRole('group', { name: GERMINAL_COMMODITY_DETAILS.temperatureLegend });
  }

  get temperatureHint(): Locator {
    return this.page.getByText(GERMINAL_COMMODITY_DETAILS.temperatureHint, { exact: true });
  }

  get temperatureOptions(): Locator {
    return this.temperatureGroup.getByRole('radio');
  }

  temperature(option: string): Locator {
    return this.page.getByRole('radio', { name: option, exact: true });
  }

  async quantityFor(species: CommodityLine): Promise<Locator> {
    return this.quantities.nth(await this.speciesPosition(species));
  }

  async packagesFor(species: CommodityLine): Promise<Locator> {
    return this.packages.nth(await this.speciesPosition(species));
  }

  async weightFor(species: CommodityLine): Promise<Locator> {
    return this.weights.nth(await this.speciesPosition(species));
  }

  async fillQuantityFor(species: CommodityLine, quantity: string): Promise<void> {
    await (await this.quantityFor(species)).fill(quantity);
  }

  async fillPackagesFor(species: CommodityLine, packages: string): Promise<void> {
    await (await this.packagesFor(species)).fill(packages);
  }

  async fillWeightFor(species: CommodityLine, weight: string): Promise<void> {
    await (await this.weightFor(species)).fill(weight);
  }

  errorLink(message: string): Locator {
    return this.errorSummary.getByRole('link', { name: message, exact: true });
  }

  private async speciesPosition(species: CommodityLine): Promise<number> {
    const label = speciesLabel(species);
    const speciesHeadings = await this.page.getByRole('heading', { level: 3 }).allTextContents();
    const index = speciesHeadings.indexOf(label);
    if (index === -1) {
      throw new Error(`No "${label}" heading among: ${speciesHeadings.join(', ')}`);
    }
    return index;
  }
}
