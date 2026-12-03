import { AnimalsAccompanyingDocumentsPage } from '@page-objects/animals/accompanying-documents-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsAccompanyingDocumentsPage extends AnimalsAccompanyingDocumentsPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }
}
