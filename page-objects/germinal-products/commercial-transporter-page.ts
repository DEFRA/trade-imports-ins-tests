import { AnimalsCommercialTransporterPage } from '@page-objects/animals/commercial-transporter-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsCommercialTransporterPage extends AnimalsCommercialTransporterPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }
}
