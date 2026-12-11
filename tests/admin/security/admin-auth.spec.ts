import { test, expect } from '@fixtures';
import { COLD_START } from '@fixtures/auth-state';

// This spec IS the sign-in journey, so it starts unauthenticated.
test.use({ storageState: COLD_START });

test.describe('Security scan (admin, auth)', { tag: '@active' }, () => {
  test('routes the sign-in redirect round trip through the ZAP proxy', async ({ pages, adminPages }) => {
    await adminPages.dashboard.open({ attemptSignIn: false });
    await expect(pages.governmentGatewaySignIn.heading).toBeVisible();

    await pages.governmentGatewaySignIn.signIn({ password: '' });
    await expect(pages.governmentGatewaySignIn.errorSummary).toBeVisible();

    await pages.governmentGatewaySignIn.signIn();
    await expect(pages.page).toHaveURL(adminPages.dashboard.expectedUrl);
    await expect(adminPages.dashboard.heading).toBeVisible();

    await adminPages.dashboard.linkSignOut.click();
    await expect(pages.signOut.heading).toBeVisible();
  });
});
