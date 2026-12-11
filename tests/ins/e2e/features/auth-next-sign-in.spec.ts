import { test, expect } from '@fixtures';
import { COLD_START } from '@fixtures/auth-state';
import { requireBaseUrl } from '@page-objects/shared/base-page';
import { IDM_STUB_USERS } from '@domain/ins/constants/idm-stub-users';
import { STACK_SESSION_SEALING_KEY_VERSION } from '@domain/ins/constants/auth-session';

test.use({ storageState: COLD_START });

test.describe('Signing in through the INS auth service', { tag: ['@compose', '@idm'] }, () => {
  test('Luke signs in through the routing proxy and returns to it holding the session cookie and no binding cookie', async ({
    pages,
    insPages,
  }) => {
    const routingProxyBaseUrl = requireBaseUrl('TRADE_IMPORTS_ROUTING_PROXY_URL');
    const base64Url = '[\\w-]+';
    const sealingKeyVersionThenSealedSession = new RegExp(`^${STACK_SESSION_SEALING_KEY_VERSION}\\.${base64Url}$`);

    await insPages.authNextSignInStart.open();
    await pages.idmStubSignIn.signInAs(IDM_STUB_USERS.lukeSkywalker.email);

    await expect(pages.page).toHaveURL(`${routingProxyBaseUrl}/`);
    const cookies = await pages.page.context().cookies(routingProxyBaseUrl);
    const session = cookies.find(({ name }) => name === '__Host-ins-session');
    expect(cookies.map(({ name }) => name)).not.toContain('__Host-ins-signin-binding');
    expect(session).toMatchObject({ path: '/', secure: true, httpOnly: true, sameSite: 'Lax' });
    expect(session?.value).toMatch(sealingKeyVersionThenSealedSession);
  });
});

test.describe('Loading a page on a live INS session', { tag: ['@compose', '@idm'] }, () => {
  const luke = IDM_STUB_USERS.lukeSkywalker;

  test('Luke opens the session page with no session, signs in, and lands back on it showing his name, organisation and roles', async ({
    pages,
    insPages,
    insJourney,
  }) => {
    const sessionPage = insPages.authNextSession;
    const routingProxyBaseUrl = requireBaseUrl('TRADE_IMPORTS_ROUTING_PROXY_URL');

    await insJourney.toSessionPageSignedInAs(luke.email);

    await expect(pages.page).toHaveURL(`${routingProxyBaseUrl}${sessionPage.path}`);
    await expect(sessionPage.name).toHaveText(luke.displayName);
    await expect(sessionPage.organisation).toHaveText(`${luke.firstOrganisation.name} (${luke.firstOrganisation.id})`);
    await expect(sessionPage.roles).toHaveText(luke.firstOrganisation.approvedRoles.join(', '));
  });

  test("Opening the session page again moves the session's last-seen time on", async ({ insPages, insJourney }) => {
    const sessionPage = insPages.authNextSession;
    await insJourney.toSessionPageSignedInAs(luke.email);
    const lastSeenAtSignIn = await sessionPage.lastSeenAt();

    await sessionPage.open();

    expect(await sessionPage.lastSeenAt()).toBeGreaterThan(lastSeenAtSignIn);
  });

  test('Losing the session cookie sends Luke through sign-in again, which IDM completes without asking, back to the session page on a new session', async ({
    pages,
    insPages,
    insJourney,
  }) => {
    const sessionPage = insPages.authNextSession;
    const routingProxyBaseUrl = requireBaseUrl('TRADE_IMPORTS_ROUTING_PROXY_URL');
    const sessionCookieValue = async () =>
      (await pages.page.context().cookies(routingProxyBaseUrl)).find(({ name }) => name === '__Host-ins-session')?.value;
    await insJourney.toSessionPageSignedInAs(luke.email);
    const firstSession = await sessionCookieValue();
    await pages.page.context().clearCookies({ name: '__Host-ins-session' });

    const signInAgain = pages.page.waitForRequest(`${routingProxyBaseUrl}/auth/next/sign-in?*`);
    await sessionPage.open();

    await signInAgain;
    await expect(pages.page).toHaveURL(`${routingProxyBaseUrl}${sessionPage.path}`);
    await expect(sessionPage.name).toHaveText(luke.displayName);
    expect(await sessionCookieValue()).not.toEqual(firstSession);
  });
});
