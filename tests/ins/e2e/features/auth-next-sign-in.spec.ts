import { type Page, type Response } from '@playwright/test';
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

test.describe('Refused callbacks', { tag: ['@compose', '@idm'] }, () => {
  const luke = IDM_STUB_USERS.lukeSkywalker;
  const routingProxyBaseUrl = () => requireBaseUrl('TRADE_IMPORTS_ROUTING_PROXY_URL');
  const callbackPath = '/auth/next/callback';

  const nextCallbackResponse = (page: Page): Promise<Response> =>
    page.waitForResponse((response) => response.url().startsWith(`${routingProxyBaseUrl()}${callbackPath}`));

  const cookiesSetBy = async (response: Response) =>
    (await response.headersArray())
      .filter(({ name }) => name.toLowerCase() === 'set-cookie')
      .map(({ value }) => ({ name: value.split('=')[0], isCleared: /Max-Age=0/.test(value) }));

  const expectSignInStartedAgainWithNoSession = async (callback: Response) => {
    expect({
      status: callback.status(),
      location: await callback.headerValue('location'),
      cookiesSet: await cookiesSetBy(callback),
    }).toEqual({
      status: 302,
      location: `${routingProxyBaseUrl()}/auth/next/sign-in`,
      cookiesSet: [{ name: '__Host-ins-signin-binding', isCleared: true }],
    });
  };

  test('A callback that repeats one already completed is sign-in-unknown: sign-in starts again, with no session cookie', async ({
    pages,
    insPages,
  }) => {
    const firstCallback = pages.page.waitForRequest(`${routingProxyBaseUrl()}${callbackPath}?*`);
    await insPages.authNextSignInStart.open();
    await pages.idmStubSignIn.signInAs(luke.email);
    const completedCallbackUrl = (await firstCallback).url();
    await expect(pages.page).toHaveURL(`${routingProxyBaseUrl()}/`);

    const repeatedCallback = nextCallbackResponse(pages.page);
    await pages.page.goto(completedCallbackUrl);

    await expectSignInStartedAgainWithNoSession(await repeatedCallback);
  });

  test('A callback from a browser without the binding cookie is sign-in-refused: sign-in starts again, with no session cookie', async ({
    pages,
    insPages,
  }) => {
    await insPages.authNextSignInStart.open();
    await expect(pages.idmStubSignIn.heading).toBeVisible();
    await pages.page.context().clearCookies({ name: '__Host-ins-signin-binding' });

    const callback = nextCallbackResponse(pages.page);
    await pages.idmStubSignIn.signInAs(luke.email);

    await expectSignInStartedAgainWithNoSession(await callback);
  });

  test('A callback carrying an error from IDM instead of a code is sign-in-refused: sign-in starts again, with no session cookie', async ({
    pages,
    insPages,
  }) => {
    const authorizeRequest = pages.page.waitForRequest((request) => request.url().includes('/oidc/auth?'));
    await insPages.authNextSignInStart.open();
    const state = new URL((await authorizeRequest).url()).searchParams.get('state') ?? '';
    await expect(pages.idmStubSignIn.heading).toBeVisible();

    const callback = nextCallbackResponse(pages.page);
    await pages.page.goto(`${routingProxyBaseUrl()}${callbackPath}?${new URLSearchParams({ error: 'access_denied', state })}`);

    await expectSignInStartedAgainWithNoSession(await callback);
  });

  test('Signing in for an organisation where Luke has no approved role is access-refused: the refusal page offers another organisation, with no session cookie', async ({
    pages,
    insPages,
  }) => {
    const accessRefusedPage = insPages.authNextAccessRefused;
    const callback = nextCallbackResponse(pages.page);
    await insPages.authNextSignInStart.open({
      relationshipId: luke.organisationWithOnlyAPendingRole.relationshipId,
    });
    await pages.idmStubSignIn.signInAs(luke.email);

    const refused = await callback;
    expect({ status: refused.status(), cookiesSet: await cookiesSetBy(refused) }).toEqual({
      status: 403,
      cookiesSet: [{ name: '__Host-ins-signin-binding', isCleared: true }],
    });
    await expect(accessRefusedPage.heading).toBeVisible();
    await expect(accessRefusedPage.btnChooseAnotherOrganisation).toHaveAttribute(
      'href',
      `${routingProxyBaseUrl()}/auth/next/sign-in?forceReselection=true`,
    );
  });
});
