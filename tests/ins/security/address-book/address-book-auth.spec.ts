import { escapeRegex } from '@page-objects/shared/escape-regex';
import { test, expect } from '@fixtures';
import { COLD_START } from '@fixtures/auth-state';

test.use({ storageState: COLD_START });

test.describe('Security scan (ins, auth)', { tag: '@active' }, () => {
  test('routes the sign-in redirect round trip through the ZAP proxy', async ({ animalsJourney, pages, insPages }) => {
    await animalsJourney.toSignIn((attemptSignIn) => insPages.addressBookAddressType.open({ attemptSignIn }));
    await expect(pages.governmentGatewaySignIn.heading).toBeVisible();

    await pages.governmentGatewaySignIn.signIn({ userId: 'invalid' });
    await expect(pages.governmentGatewaySignIn.errorSummary).toBeVisible();

    await pages.governmentGatewaySignIn.signIn();
    await expect(pages.page).toHaveURL(new RegExp(`${escapeRegex(insPages.addressBookAddressType.expectedUrl)}$`));
    await expect(insPages.addressBookAddressType.heading).toBeVisible();

    await insPages.addressBookAddressType.linkSignOut.click();
    await expect(pages.signOut.heading).toBeVisible();
  });
});
