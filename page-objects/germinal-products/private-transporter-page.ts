import { AnimalsPrivateTransporterPage } from '@page-objects/animals/private-transporter-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsPrivateTransporterPage extends AnimalsPrivateTransporterPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }
}
