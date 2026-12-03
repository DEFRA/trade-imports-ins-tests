import { AnimalsTransporterPage } from '@page-objects/animals/transporter-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsTransporterPage extends AnimalsTransporterPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }
}
