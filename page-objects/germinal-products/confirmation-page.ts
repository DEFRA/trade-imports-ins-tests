import { AnimalsConfirmationPage } from '@page-objects/animals/confirmation-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsConfirmationPage extends AnimalsConfirmationPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }
}
