import { AnimalsOriginOfImportPage } from '@page-objects/animals/origin-of-import-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsOriginOfImportPage extends AnimalsOriginOfImportPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  async openFromStart(): Promise<void> {
    await this.navigateToService(`${this.setBase}/start`);
    await this.signInWhenRequested(true, {});
  }
}
