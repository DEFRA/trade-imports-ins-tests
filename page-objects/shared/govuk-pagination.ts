import { type Locator, type Page } from '@playwright/test';

export function govukPagination(page: Page): Locator {
  return page.locator('.govuk-pagination');
}

export function govukPaginationNext(page: Page): Locator {
  return govukPagination(page).getByRole('link', { name: 'Next', exact: true });
}

export function govukPaginationPrevious(page: Page): Locator {
  return govukPagination(page).getByRole('link', { name: 'Previous', exact: true });
}
