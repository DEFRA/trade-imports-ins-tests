import { type Locator, type Page } from '@playwright/test';
import { GERMINAL_CONFIRMATION } from '@domain/germinal-products/constants/germinal-products-pages';
import { NotificationPage } from '@page-objects/shared/base-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsConfirmationPage extends NotificationPage {
  constructor(page: Page) {
    super(page, 'confirmation');
  }

  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'Import notification submitted' });
  }

  get referencePanel(): Locator {
    return this.page.locator('.govuk-panel--confirmation');
  }

  get referenceNumber(): Locator {
    return this.referencePanel.locator('strong');
  }

  get sectionHeadings(): Locator {
    return this.page.getByRole('main').getByRole('heading', { level: 2 });
  }

  get outstandingItems(): Locator {
    return this.page
      .getByRole('heading', { name: GERMINAL_CONFIRMATION.headings.outstanding })
      .locator('~ ul')
      .first()
      .getByRole('listitem');
  }

  get viewOrChangeSentence(): Locator {
    return this.page.getByRole('heading', { name: GERMINAL_CONFIRMATION.headings.viewOrAmend }).locator('~ p').first();
  }

  get dashboardLink(): Locator {
    return this.page.getByRole('link', { name: 'Return to your dashboard', exact: true });
  }

  private get transportingParagraphs(): Locator {
    return this.page.getByRole('heading', { name: GERMINAL_CONFIRMATION.headings.transporting }).locator('~ p');
  }

  get transportingBullets(): Locator {
    return this.page
      .getByRole('heading', { name: GERMINAL_CONFIRMATION.headings.transporting })
      .locator('~ ul')
      .first()
      .getByRole('listitem');
  }

  transportingParagraph(text: string): Locator {
    return this.transportingParagraphs.filter({ hasText: text });
  }

  get contactHmrcLink(): Locator {
    return this.page.getByRole('link', { name: 'contact HMRC (opens in a new tab)', exact: true });
  }

  get callChargesLink(): Locator {
    return this.page.getByRole('link', { name: 'Find out about call charges (opens in a new tab)', exact: true });
  }
}
