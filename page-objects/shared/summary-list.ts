import type { Locator, Page } from '@playwright/test';

export function valueOfTerm(scope: Locator, key: string): Locator {
  return scope
    .getByRole('term')
    .filter({ has: scope.page().getByText(key, { exact: true }) })
    .locator('xpath=following-sibling::dd[1]');
}

const pageOf = (scope: Page | Locator): Page =>
  typeof (scope as Locator).page === 'function' ? (scope as Locator).page() : (scope as Page);

export function rowByKey(scope: Page | Locator, key: string): Locator {
  const page = pageOf(scope);
  return scope
    .locator('.govuk-summary-list__row')
    .filter({ has: page.locator('.govuk-summary-list__key').getByText(key, { exact: true }) });
}
