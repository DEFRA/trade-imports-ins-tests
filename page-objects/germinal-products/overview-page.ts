import { AnimalsOverviewPage } from '@page-objects/animals/overview-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsOverviewPage extends AnimalsOverviewPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }
}
