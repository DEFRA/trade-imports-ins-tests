import { GERMINAL_REVIEW } from '@domain/animals/constants/germinal-products-pages';
import type { CommodityLine } from '@domain/animals/constants/commodity-lines';
import { AnimalsNotificationViewPage } from '@page-objects/animals/notification-view-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';
import type { Locator } from '@playwright/test';

export class GerminalProductsNotificationViewPage extends AnimalsNotificationViewPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  get commodityDetailsHeaderLinks(): Locator {
    return this.summaryCard(GERMINAL_REVIEW.commodityDetailsCard).locator('.govuk-summary-card__title-wrapper').getByRole('link');
  }

  get temperatureChangeLink(): Locator {
    return this.summaryCard(GERMINAL_REVIEW.commodityDetailsCard).locator('.govuk-summary-list__actions').getByRole('link');
  }

  identificationDetails(line: CommodityLine): Locator {
    return this.speciesBlock(line).locator(`h5:text-is("${GERMINAL_REVIEW.identificationHeading}") ~ dl`);
  }

  async speciesBlockId(line: CommodityLine): Promise<string> {
    const id = await this.speciesBlock(line).getAttribute('id');
    if (id === null) {
      throw new Error('The species block has no id to link to');
    }
    return id;
  }
}
