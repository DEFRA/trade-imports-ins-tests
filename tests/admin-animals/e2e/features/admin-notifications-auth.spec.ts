import { test, expect } from '@fixtures';
import { COLD_START } from '@fixtures/auth-state';

// These tests ARE the sign-in journey, so they start unauthenticated.
test.use({ storageState: COLD_START });

test.describe('Notifications (admin) (unauthenticated entry)', { tag: '@defra-id-sign-in' }, () => {
  test.beforeEach(async ({ adminPages }) => {
    await adminPages.notifications.open({ attemptSignIn: false });
  });

  test('lands on the sign in page when opening a page further in the journey', async ({ pages }) => {
    await expect(pages.page).toHaveURL(pages.governmentGatewaySignIn.expectedUrl);
    await expect(pages.governmentGatewaySignIn.heading).toBeVisible();
  });

  test('allows signing into a page further in the journey', async ({ pages, adminPages }) => {
    await pages.governmentGatewaySignIn.signIn();
    await expect(pages.page).toHaveURL(adminPages.notifications.expectedUrl);
    await expect(adminPages.notifications.heading).toBeVisible();
  });
});
