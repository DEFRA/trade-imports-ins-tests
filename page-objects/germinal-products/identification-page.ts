import { expect, type Locator } from '@playwright/test';
import { speciesLabel, type CommodityLine } from '@domain/germinal-products/constants/commodity-lines';
import { GERMINAL_IDENTIFICATION } from '@domain/germinal-products/constants/germinal-products-pages';
import { GerminalProductsSelectedCommoditiesTable } from '@page-objects/germinal-products/selected-commodities-table';
import { NotificationPage } from '@page-objects/shared/base-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

type IdentificationAnswers = { donor: string; collectionDate: string; productionDate: string; identificationMark: string };

export class GerminalProductsIdentificationPage extends NotificationPage {
  readonly selectedCommodities = new GerminalProductsSelectedCommoditiesTable(this.page);

  constructor(page: ConstructorParameters<typeof NotificationPage>[0]) {
    super(page, 'commodities/identification');
  }

  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: GERMINAL_IDENTIFICATION.heading });
  }

  get caption(): Locator {
    return this.page.getByText(GERMINAL_IDENTIFICATION.caption, { exact: true });
  }

  get textFields(): Locator {
    return this.page.getByRole('textbox');
  }

  get fieldLabels(): Locator {
    return this.page.getByRole('main').locator('label');
  }

  get columnHeadings(): Locator {
    return this.selectedCommodities.table.getByRole('columnheader');
  }

  panelHeading(species: CommodityLine): Locator {
    return this.page.getByRole('heading', { level: 3, name: speciesLabel(species), exact: true });
  }

  formHeading(species: CommodityLine): Locator {
    return this.page.getByRole('heading', {
      level: 4,
      name: GERMINAL_IDENTIFICATION.formHeading(speciesLabel(species)),
      exact: true,
    });
  }

  get changeQuantityLink(): Locator {
    return this.page.getByRole('link', { name: GERMINAL_IDENTIFICATION.changeQuantityLink });
  }

  get donor(): Locator {
    return this.page.getByLabel(GERMINAL_IDENTIFICATION.donorLabel, { exact: true });
  }

  get collectionDate(): Locator {
    return this.page.getByLabel(GERMINAL_IDENTIFICATION.collectionDateLabel, { exact: true });
  }

  get productionDate(): Locator {
    return this.page.getByLabel(GERMINAL_IDENTIFICATION.productionDateLabel, { exact: true });
  }

  get identificationMark(): Locator {
    return this.page.getByLabel(GERMINAL_IDENTIFICATION.identificationMarkLabel, { exact: true });
  }

  async expectAnswersShown(answers: IdentificationAnswers): Promise<void> {
    await expect(this.donor).toHaveValue(answers.donor);
    await expect(this.collectionDate).toHaveValue(answers.collectionDate);
    await expect(this.productionDate).toHaveValue(answers.productionDate);
    await expect(this.identificationMark).toHaveValue(answers.identificationMark);
  }

  async fillDonorForSpeciesUpTo(count: number, donor: string): Promise<void> {
    for (let position = 0; position < count; position += 1) {
      await this.donor.nth(position).fill(donor);
    }
  }

  donorFor(position: number): Locator {
    return this.donor.nth(position);
  }

  get errorTitle(): Locator {
    return this.errorSummary.getByRole('heading', { name: GERMINAL_IDENTIFICATION.errorSummaryTitle });
  }

  /** The inline error text of one field, after its "Error:" prefix. */
  inlineErrorOf(field: Locator): Locator {
    return field.locator('xpath=ancestor::*[contains(@class,"govuk-form-group")][1]').locator('.govuk-error-message');
  }

  get chooseDateToggles(): Locator {
    return this.page.getByRole('button', { name: GERMINAL_IDENTIFICATION.chooseDateToggle });
  }

  async fillAnswers(answers: IdentificationAnswers): Promise<void> {
    await this.donor.fill(answers.donor);
    await this.collectionDate.fill(answers.collectionDate);
    await this.productionDate.fill(answers.productionDate);
    await this.identificationMark.fill(answers.identificationMark);
  }
}
