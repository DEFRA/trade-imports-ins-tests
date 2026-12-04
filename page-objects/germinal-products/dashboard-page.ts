import { type Locator } from '@playwright/test';
import type { SortByValue } from '@domain/animals/constants/sort-by-values';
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

  get dropdownSort(): Locator {
    return this.page.getByLabel('Sort by');
  }

  get btnUpdateSort(): Locator {
    return this.page.getByRole('button', { name: 'Update sort' });
  }

  get filterHeading(): Locator {
    return this.page.getByRole('heading', { level: 3, name: 'Filter notifications' });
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

  notificationCardAt(index: number): Locator {
    return this.notificationCards.nth(index);
  }

  private cardField(card: Locator, term: string): Locator {
    return card.locator('dt').filter({ hasText: term }).locator('xpath=following-sibling::dd[1]');
  }

  notificationCardDetails(index: number) {
    const card = this.notificationCardAt(index);
    return {
      heading: card.getByRole('heading', { level: 3 }),
      commodity: this.cardField(card, 'Commodity'),
      origin: this.cardField(card, 'Origin'),
      arrivalAtDestination: this.cardField(card, 'Arrival at destination'),
      consignee: this.cardField(card, 'Consignee'),
      consignor: this.cardField(card, 'Consignor'),
      status: this.cardField(card, 'Status'),
      dateCreated: this.cardField(card, 'Date created'),
    };
  }

  async searchFor(reference: string): Promise<void> {
    await this.page.getByLabel('Keyword or reference').fill(reference);
    await this.page.getByRole('button', { name: 'Search', exact: true }).click();
    await this.page.getByLabel('Keyword or reference').waitFor();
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

  formatResultsRangeLabel({ start, end, total }: ResultsRange): string {
    if (total === 1) return 'Showing 1 Result';
    if (start === end) return `Showing ${start} of ${total} Results`;
    return `Showing ${start} to ${end} of ${total} Results`;
  }

  override get pagination(): Locator {
    return this.page.locator('.govuk-pagination');
  }

  override get nextPageLink(): Locator {
    return this.pagination.getByRole('link', { name: 'Next', exact: true });
  }

  override get previousPageLink(): Locator {
    return this.pagination.getByRole('link', { name: 'Previous', exact: true });
  }

  async getPaginationTotalPages(): Promise<number> {
    const range = await this.getResultsRange();
    if (!range) throw new Error('Could not parse the dashboard results range');

    const currentPage = this.currentPageFromUrl();
    const pageSize = currentPage === 1 ? range.end : Math.floor((range.start - 1) / (currentPage - 1));
    return Math.ceil(range.total / pageSize);
  }

  async openDashboardPage(pageNumber: number): Promise<void> {
    await this.navigateToFrontend(pageNumber <= 1 ? this.expectedUrl : `${this.expectedUrl}?page=${pageNumber}`);
    await this.heading.waitFor({ state: 'visible' });
    await this.waitForNotificationList();
  }

  async goToLastPage(): Promise<number> {
    const totalPages = await this.getPaginationTotalPages();
    await this.openDashboardPage(totalPages);
    return totalPages;
  }

  currentPageFromUrl(): number {
    const pageParam = new URL(this.page.url()).searchParams.get('page');
    const page = Number.parseInt(pageParam ?? '1', 10);
    return Number.isNaN(page) ? 1 : page;
  }

  async waitForNotificationList(): Promise<void> {
    await this.resultsLabel.waitFor({ state: 'visible', timeout: 10000 });
  }

  async sortBy(sortByValue: SortByValue): Promise<void> {
    await this.dropdownSort.selectOption(sortByValue);
    await this.btnUpdateSort.click();
  }

  private cardAction(reference: string, text: string, role: 'button' | 'link'): Locator {
    return this.notificationCard(reference).getByRole(role, {
      name: `${text} notification ${reference}`,
    });
  }

  copyAsNew(reference: string): Locator {
    return this.cardAction(reference, 'Copy as new', 'button');
  }

  amend(reference: string): Locator {
    return this.cardAction(reference, 'Amend', 'link');
  }

  view(reference: string): Locator {
    return this.cardAction(reference, 'View', 'link');
  }

  resume(reference: string): Locator {
    return this.cardAction(reference, 'Resume', 'link');
  }

  delete(reference: string): Locator {
    return this.cardAction(reference, 'Delete', 'link');
  }

  async open({ attemptSignIn = true, ...identity }: OpenOptions = {}): Promise<void> {
    await this.navigateToFrontend(this.expectedUrl);
    await this.signInWhenRequested(attemptSignIn, identity);

    if (attemptSignIn) {
      try {
        await this.heading.waitFor({ state: 'visible', timeout: 5000 });
        await this.waitForNotificationList();
      } catch {
        console.warn('Auth retry triggered — initial sign-in did not land on dashboard within 5s');
        await this.navigateToFrontend(this.expectedUrl);
        await this.signInWhenRequested(true);
        await this.heading.waitFor({ state: 'visible', timeout: 5000 });
        await this.waitForNotificationList();
      }
    }
  }
}
