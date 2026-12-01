import { AnimalsPartyPickerPage } from '@page-objects/animals/party-picker-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsPartyPickerPage extends AnimalsPartyPickerPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }
}
