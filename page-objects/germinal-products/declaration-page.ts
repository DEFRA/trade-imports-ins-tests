import { AnimalsDeclarationPage } from '@page-objects/animals/declaration-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsDeclarationPage extends AnimalsDeclarationPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }
}
