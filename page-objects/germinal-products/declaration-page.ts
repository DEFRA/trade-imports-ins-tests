import { type Locator, type Page } from '@playwright/test';
import { NotificationPage } from '@page-objects/shared/base-page';
import { DeclarationContent } from '@page-objects/germinal-products/declaration-content';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsDeclarationPage extends NotificationPage {
  constructor(page: Page) {
    super(page, 'declaration');
  }

  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  get content(): DeclarationContent {
    return new DeclarationContent(this.page);
  }

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'Declaration' });
  }

  get confirmation(): Locator {
    return this.page.getByRole('checkbox', { name: /I confirm that I have reviewed/ });
  }

  get continueButton(): Locator {
    return this.page.getByRole('button', { name: 'Continue' });
  }
}
