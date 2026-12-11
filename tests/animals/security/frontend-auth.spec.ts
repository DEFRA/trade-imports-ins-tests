import { test, expect } from '@fixtures';
import { COLD_START } from '@fixtures/auth-state';

// This spec IS the sign-in journey, so it starts unauthenticated.
test.use({ storageState: COLD_START });

test.describe('Security scan (frontend, auth)', { tag: '@active' }, () => {
  test('routes the sign-in redirect round trip through the ZAP proxy', async ({ animalsJourney, pages, animalsPages }) => {
    // /auth/sign-in and /auth/sign-in-oidc are documented as in scope
    // (docs/security.md) but every other spec here starts pre-authenticated.
    await animalsJourney.toSignIn((attemptSignIn) => animalsPages.dashboard.open({ attemptSignIn }));
    await expect(pages.governmentGatewaySignIn.heading).toBeVisible();

    await pages.governmentGatewaySignIn.signIn({ userId: 'invalid' });
    await expect(pages.governmentGatewaySignIn.errorSummary).toBeVisible();

    await pages.governmentGatewaySignIn.signIn();
    await expect(pages.page).toHaveURL(animalsPages.dashboard.expectedUrl);
    await expect(animalsPages.dashboard.heading).toBeVisible();

    await animalsPages.dashboard.linkSignOut.click();
    await expect(pages.signOut.heading).toBeVisible();
  });
});
