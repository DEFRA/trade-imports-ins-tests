import { expect, type Locator } from '@playwright/test';
import { speciesLabel, type CommodityLine } from '@domain/animals/constants/commodity-lines';
import { GERMINAL_IDENTIFICATION } from '@domain/animals/constants/germinal-products-pages';
import { SelectedCommoditiesTable } from '@page-objects/animals/selected-commodities-table';
import { NotificationPage } from '@page-objects/shared/base-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

type IdentificationAnswers = { donor: string; collectionDate: string; productionDate: string; identificationMark: string };

export class GerminalProductsIdentificationPage extends NotificationPage {
  readonly selectedCommodities = new SelectedCommoditiesTable(this.page);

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

  async fillDonorForEverySpecies(donor: string): Promise<void> {
    const donorFields = this.donor;
    const count = await donorFields.count();
    for (let position = 0; position < count; position += 1) {
      await donorFields.nth(position).fill(donor);
    }
  }

  async fillAnswers(answers: IdentificationAnswers): Promise<void> {
    await this.donor.fill(answers.donor);
    await this.collectionDate.fill(answers.collectionDate);
    await this.productionDate.fill(answers.productionDate);
    await this.identificationMark.fill(answers.identificationMark);
  }
}
