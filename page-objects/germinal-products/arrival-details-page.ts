import { AnimalsArrivalDetailsPage } from '@page-objects/animals/arrival-details-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsArrivalDetailsPage extends AnimalsArrivalDetailsPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }
}
