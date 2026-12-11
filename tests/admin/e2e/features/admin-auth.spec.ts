import { test, expect } from '@fixtures';
import { COLD_START } from '@fixtures/auth-state';

// These tests ARE the sign-in journey, so they start unauthenticated.
test.use({ storageState: COLD_START });

test.describe('Authentication (admin)', { tag: '@defra-id-sign-in' }, () => {
  test.beforeEach(async ({ adminPages }) => {
    await adminPages.dashboard.open({ attemptSignIn: false });
  });

  test('lands on the sign in page when opening the admin dashboard', async ({ pages }) => {
    await expect(pages.page).toHaveURL(pages.governmentGatewaySignIn.expectedUrl);
    await expect(pages.governmentGatewaySignIn.heading).toBeVisible();
  });

  test('allows signing into the admin dashboard', { tag: '@smoke' }, async ({ pages, adminPages }) => {
    await pages.governmentGatewaySignIn.signIn();
    await expect(pages.page).toHaveURL(adminPages.dashboard.expectedUrl);
    await expect(adminPages.dashboard.heading).toBeVisible();
  });

  test('displays an error message when signing in with empty credentials', async ({ pages }) => {
    await pages.governmentGatewaySignIn.signIn({ userId: '', password: '' });
    await expect(pages.page).toHaveURL(pages.governmentGatewaySignIn.expectedUrl);
    await expect(pages.governmentGatewaySignIn.errorSummary).toContainText(
      'Enter a valid 10-digit customer reference number (CRN) and password',
    );
  });

  test('displays an error message when signing in with empty password', async ({ pages }) => {
    await pages.governmentGatewaySignIn.signIn({ password: '' });
    await expect(pages.page).toHaveURL(pages.governmentGatewaySignIn.expectedUrl);
    await expect(pages.governmentGatewaySignIn.errorSummary).toContainText(
      'Enter a valid 10-digit customer reference number (CRN) and password',
    );
  });

  test('allows signing out after signing in', async ({ pages, adminPages }) => {
    await pages.governmentGatewaySignIn.signIn();
    await adminPages.dashboard.linkSignOut.click();
    await expect(pages.page).toHaveURL(pages.signOut.expectedUrl);
    await expect(pages.signOut.heading).toBeVisible();
  });

  test('displays signed in user after signing in', async ({ pages, adminPages }) => {
    await pages.governmentGatewaySignIn.signIn();
    await expect(adminPages.dashboard.user()).toBeVisible();
  });

  test('lands on the sign in page when reopening the admin dashboard after sign out', async ({ pages, adminPages }) => {
    await pages.governmentGatewaySignIn.signIn();
    await adminPages.dashboard.linkSignOut.click();
    await adminPages.dashboard.open({ attemptSignIn: false });
    await expect(pages.page).toHaveURL(pages.governmentGatewaySignIn.expectedUrl);
    await expect(pages.governmentGatewaySignIn.heading).toBeVisible();
  });
});
