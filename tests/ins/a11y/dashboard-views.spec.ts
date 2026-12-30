import { test, expect, WCAG_STANDARD } from '@fixtures/a11y';
import { dashboardSortValues } from '@domain/ins/constants/dashboard-sort-values';

const noMatchReferenceNumber = 'GBN-AG-26-ZZZZZZ';

test.describe(`Accessibility ${WCAG_STANDARD.name}`, { tag: '@a11y' }, () => {
  test.beforeEach(async ({ insPages }) => {
    await insPages.dashboard.open();
  });

  test('the dashboard has no accessibility violations in its default and sorted views, and the not found page has none', async ({
    pages,
    insPages,
    insJourney,
    runA11yScan,
    animalsSeededJourney,
  }) => {
    const referenceNumber = await animalsSeededJourney.createSubmittedNotification();

    await test.step('Dashboard (populated list)', async () => {
      await insJourney.toPopulatedDashboard(referenceNumber);
      await expect(insPages.dashboard.dropdownSort).toBeVisible();
      await runA11yScan();
    });

    await test.step('Dashboard (sorted)', async () => {
      await insPages.dashboard.sortBy(dashboardSortValues.updatedOldestFirst);
      await insPages.dashboard.heading.waitFor();
      await runA11yScan();
    });

    await test.step('Page not found', async () => {
      await pages.page.goto('/no-such-page');
      await pages.page.getByRole('heading', { name: '404' }).waitFor();
      await runA11yScan();
    });
  });

  test('the dashboard has no accessibility violations when searched', async ({
    insPages,
    insJourney,
    runA11yScan,
    animalsSeededJourney,
  }) => {
    const referenceNumber = await animalsSeededJourney.createSubmittedNotification();

    await test.step('Dashboard (search match)', async () => {
      await insJourney.toDashboardSearchFor(referenceNumber);
      await expect(insPages.dashboard.row(referenceNumber)).toHaveCount(1);
      await runA11yScan();
    });

    await test.step('Dashboard (search no-match)', async () => {
      await insPages.dashboard.searchForReference(noMatchReferenceNumber);
      await insPages.dashboard.noSearchResults.waitFor();
      await runA11yScan();
    });
  });

  test.describe('pagination', () => {
    test.beforeEach(async ({ insPages }) => {
      const hasPagination = await insPages.dashboard.pagination.isVisible();
      test.skip(
        !hasPagination,
        'Requires more than one page of notifications (seeded in compose; CDP environments normally have sufficient data).',
      );
    });

    test('the dashboard has no accessibility violations when paginated', async ({ insPages, runA11yScan }) => {
      await insPages.dashboard.nextPageLink.click();
      await insPages.dashboard.heading.waitFor();
      await runA11yScan();
    });
  });
});
