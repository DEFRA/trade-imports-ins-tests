import type { Locator } from '@playwright/test';
import { AnimalsOverviewPage } from '@page-objects/animals/overview-page';
import { GERMINAL_OVERVIEW } from '@domain/animals/constants/germinal-products-pages';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsOverviewPage extends AnimalsOverviewPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  get quantityTotalRegion(): Locator {
    return this.region(GERMINAL_OVERVIEW.quantityRegion);
  }
}
