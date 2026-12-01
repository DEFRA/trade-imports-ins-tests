import { type Locator } from '@playwright/test';
import { AnimalsCommoditySelectionPage } from '@page-objects/animals/commodity-selection-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';
import { GERMINAL_COMMODITY_INSET, GERMINAL_SEARCH_HINT } from '@domain/animals/constants/germinal-products-pages';

export class GerminalProductsCommoditySelectionPage extends AnimalsCommoditySelectionPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  get healthCertificateInset(): Locator {
    return this.page.getByText(GERMINAL_COMMODITY_INSET, { exact: true });
  }

  override get searchHint(): Locator {
    return this.page.getByText(GERMINAL_SEARCH_HINT, { exact: true });
  }
}
