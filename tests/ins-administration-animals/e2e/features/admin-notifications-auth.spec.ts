import { test, expect } from '@fixtures';
import { COLD_START } from '@fixtures/auth-state';

// These tests ARE the sign-in journey, so they start unauthenticated.
test.use({ storageState: COLD_START });

test.describe('Notifications (admin) (unauthenticated entry)', { tag: '@auth' }, () => {
  test.beforeEach(async ({ insAdministrationPages }) => {
    await insAdministrationPages.notifications.open({ attemptSignIn: false });
  });

  test('lands on the sign in page when opening a page further in the journey', async ({ pages }) => {
    await expect(pages.page).toHaveURL(pages.signIn.expectedUrl);
    await expect(pages.signIn.heading).toBeVisible();
  });

  test('allows signing into a page further in the journey', async ({ pages, insAdministrationPages }) => {
    await pages.signIn.signIn();
    await expect(pages.page).toHaveURL(insAdministrationPages.notifications.expectedUrl);
    await expect(insAdministrationPages.notifications.heading).toBeVisible();
  });
});
