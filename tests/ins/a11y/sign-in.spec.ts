import { test, WCAG_STANDARD } from '@fixtures/a11y';
import { COLD_START } from '@fixtures/auth-state';

test.use({ storageState: COLD_START });

const stubErrorSummaryList = '.govuk-error-summary__list';

test.describe(`Accessibility ${WCAG_STANDARD.name}`, { tag: '@a11y' }, () => {
  test('the sign-in page has no accessibility violations on initial load, and none outside the stub error summary list with an error', async ({
    pages,
    insPages,
    runA11yScan,
  }) => {
    await insPages.dashboard.open({ attemptSignIn: false });

    await test.step('Sign in', async () => {
      await pages.governmentGatewaySignIn.heading.waitFor();
      await runA11yScan();
    });

    await test.step('Sign in with an error', async () => {
      await pages.governmentGatewaySignIn.signIn({ userId: 'invalid' });
      await pages.governmentGatewaySignIn.errorSummary.waitFor();
      await runA11yScan({ exclude: stubErrorSummaryList });
    });
  });

  test('the unauthorised page has no accessibility violations', async ({ pages, runA11yScan }) => {
    await pages.signInError.openUnauthorised();

    await runA11yScan();
  });
});
