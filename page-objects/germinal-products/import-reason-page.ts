import { AnimalsImportReasonPage } from '@page-objects/animals/import-reason-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsImportReasonPage extends AnimalsImportReasonPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }
}
