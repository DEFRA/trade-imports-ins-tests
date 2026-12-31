import { type Locator } from '@playwright/test';
import { BasePage, type OpenOptions } from '@page-objects/shared/base-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export type ResultsRange = {
  start: number;
  end: number;
  total: number;
};

export class GerminalProductsDashboardPage extends BasePage {
  readonly expectedUrl: SetBase = SET_BASES.germinalProducts;

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'Import notification service' });
  }

  get introduction(): Locator {
    return this.page.getByText('Use this service to tell the authorities about germinal products you are importing.', { exact: false });
  }

  get btnCreateNewNotification(): Locator {
    return this.page.getByRole('button', { name: 'Start a new notification' });
  }

  get searchForm(): Locator {
    return this.page.getByTestId('notification-search-form');
  }

  get inputReferenceSearch(): Locator {
    return this.searchForm.getByLabel('Keyword or reference');
  }

  get btnSearch(): Locator {
    return this.searchForm.getByRole('button', { name: 'Search' });
  }

  get resultsLabel(): Locator {
    return this.page.locator('.notification-list__results');
  }

  get deletedBanner(): Locator {
    return this.page.getByText('The notification has been deleted.');
  }

  get notificationCards(): Locator {
    return this.page.locator('.govuk-summary-card');
  }

  notificationCard(reference: string): Locator {
    return this.notificationCards.filter({ hasText: reference });
  }

  cardStatusTag(reference: string): Locator {
    return this.cardField(this.notificationCard(reference), 'Status').locator('.govuk-tag');
  }

  private cardField(card: Locator, term: string): Locator {
    return card.locator('dt').filter({ hasText: term }).locator('xpath=following-sibling::dd[1]');
  }

  async openAndSearchFor(referenceNumber: string): Promise<void> {
    await this.open();
    await this.searchForReference(referenceNumber);
  }

  async searchForReference(referenceNumber: string): Promise<void> {
    await this.inputReferenceSearch.fill(referenceNumber);
    await Promise.all([
      this.page.waitForURL((url) => (url.searchParams.get('referenceNumber') ?? '') === referenceNumber),
      this.btnSearch.click(),
    ]);
  }

  get totalResults(): Locator {
    return this.page.getByText(/^Showing (?:1 Result|\d+(?: to \d+)? of \d+ Results)$/);
  }

  async getResultsRange(): Promise<ResultsRange | null> {
    const text = (await this.totalResults.textContent())?.trim() ?? '';
    const match = text.match(/^Showing (\d+)(?: to (\d+))? of (\d+) Results$/);
    if (!match) return null;
    return {
      start: Number(match[1]),
      end: Number(match[2] ?? match[1]),
      total: Number(match[3]),
    };
  }

  async waitForNotificationList(): Promise<void> {
    await this.resultsLabel.waitFor({ state: 'visible', timeout: 10000 });
  }

  copyAsNew(reference: string): Locator {
    return this.notificationCard(reference).getByRole('button', {
      name: `Copy as new notification ${reference}`,
    });
  }

  async open({ attemptSignIn = true, ...identity }: OpenOptions = {}): Promise<void> {
    await this.navigateToFrontend(this.expectedUrl);
    await this.signInWhenRequested(attemptSignIn, identity);

    if (attemptSignIn) {
      try {
        await this.heading.waitFor({ state: 'visible', timeout: 5000 });
        await this.waitForNotificationList();
      } catch (err: unknown) {
        console.warn('Auth retry triggered — initial sign-in did not land on dashboard within 5s', { err });
        await this.navigateToFrontend(this.expectedUrl);
        await this.signInWhenRequested(true);
        await this.heading.waitFor({ state: 'visible', timeout: 5000 });
        await this.waitForNotificationList();
      }
    }
  }
}
