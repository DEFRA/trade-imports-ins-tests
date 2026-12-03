import { AnimalsTransporterAddPage } from '@page-objects/animals/transporter-add-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsTransporterAddPage extends AnimalsTransporterAddPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }
}
