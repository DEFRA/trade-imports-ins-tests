import { AnimalsTransitedCountriesPage } from '@page-objects/animals/transited-countries-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsTransitedCountriesPage extends AnimalsTransitedCountriesPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }
}
