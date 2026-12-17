import { test, expect } from '@fixtures';
import { COLD_START } from '@fixtures/auth-state';

test.use({ storageState: COLD_START });

test.describe('Security scan (frontend, auth)', { tag: '@active' }, () => {
  test('completes the sign-in redirect round trip', async ({ animalsJourney, pages, animalsPages }) => {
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
