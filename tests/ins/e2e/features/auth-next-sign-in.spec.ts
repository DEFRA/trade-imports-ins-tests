import { type Page, type Response } from '@playwright/test';
import { test, expect } from '@fixtures';
import { COLD_START } from '@fixtures/auth-state';
import { getRoutingProxyBaseUrl } from '@config/service-base-urls';
import { routingProxyCookie } from '@utils/routing-proxy-cookie';
import { IDM_STUB_USERS } from '@domain/ins/constants/idm-stub-users';
import { INS_SESSION_COOKIE, INS_SIGNIN_BINDING_COOKIE, STACK_SESSION_SEALING_KEY_VERSION } from '@domain/ins/constants/auth-session';

test.use({ storageState: COLD_START });

const callbackPath = '/auth/next/callback';

const nextCallbackResponse = (page: Page): Promise<Response> =>
  page.waitForResponse((response) => response.url().startsWith(`${getRoutingProxyBaseUrl()}${callbackPath}`));

const expectRedirectedToTheProxyRoot = async (callback: Response) => {
  expect({ status: callback.status(), location: await callback.headerValue('location') }).toEqual({
    status: 302,
    location: `${getRoutingProxyBaseUrl()}/`,
  });
};

test.describe('Signing in through the INS auth service', { tag: ['@compose', '@idm'] }, () => {
  test('Luke signs in through the routing proxy, is sent back to its root, and holds the session cookie and no binding cookie', async ({
    pages,
    insPages,
  }) => {
    const signInStart = insPages.authNextSignInStart;
    const base64Url = '[\\w-]+';
    const sealingKeyVersionThenSealedSession = new RegExp(`^${STACK_SESSION_SEALING_KEY_VERSION}\\.${base64Url}$`);
    const callback = nextCallbackResponse(pages.page);

    await signInStart.open();
    await pages.idmStubSignIn.signInAs(IDM_STUB_USERS.lukeSkywalker.email);

    await expectRedirectedToTheProxyRoot(await callback);
    const session = await routingProxyCookie(pages.page.context(), INS_SESSION_COOKIE);
    expect(await routingProxyCookie(pages.page.context(), INS_SIGNIN_BINDING_COOKIE)).toBeUndefined();
    expect(session).toMatchObject({ path: '/', secure: true, httpOnly: true, sameSite: 'Lax' });
    expect(session?.value).toMatch(sealingKeyVersionThenSealedSession);
  });
});

test.describe('Loading a page on a live INS session', { tag: ['@compose', '@idm'] }, () => {
  const luke = IDM_STUB_USERS.lukeSkywalker;

  test('Luke opens the session page with no session, signs in, and lands back on it showing his name, organisation and roles', async ({
    pages,
    adminPages,
    adminNavigation,
  }) => {
    const sessionPage = adminPages.session;

    await adminNavigation.toSessionPageSignedInAs(luke.email);

    await expect(pages.page).toHaveURL(`${getRoutingProxyBaseUrl()}${sessionPage.expectedUrl}`);
    await expect(sessionPage.name).toHaveText(luke.displayName);
    await expect(sessionPage.organisation).toHaveText(`${luke.firstOrganisation.name} (${luke.firstOrganisation.id})`);
    await expect(sessionPage.roles).toHaveText(luke.firstOrganisation.approvedRoles.join(', '));
  });

  test("Opening the session page again moves the session's last-seen time on", async ({ adminPages, adminNavigation }) => {
    const sessionPage = adminPages.session;
    await adminNavigation.toSessionPageSignedInAs(luke.email);
    const lastSeenAtSignIn = await sessionPage.lastSeenAt();

    await sessionPage.open();

    expect(await sessionPage.lastSeenAt()).toBeGreaterThan(lastSeenAtSignIn);
  });

  test('Losing the session cookie sends Luke through sign-in again, which IDM completes without asking, back to the session page on a new session', async ({
    pages,
    insPages,
    adminPages,
    adminNavigation,
  }) => {
    const sessionPage = adminPages.session;
    const signInStart = insPages.authNextSignInStart;
    await adminNavigation.toSessionPageSignedInAs(luke.email);
    const firstSession = (await routingProxyCookie(pages.page.context(), INS_SESSION_COOKIE))?.value;
    await pages.page.context().clearCookies({ name: INS_SESSION_COOKIE });

    const signInAgain = pages.page.waitForRequest(`${getRoutingProxyBaseUrl()}${signInStart.path}?*`);
    await sessionPage.open();

    await signInAgain;
    await expect(pages.page).toHaveURL(`${getRoutingProxyBaseUrl()}${sessionPage.expectedUrl}`);
    await expect(sessionPage.name).toHaveText(luke.displayName);
    expect((await routingProxyCookie(pages.page.context(), INS_SESSION_COOKIE))?.value).not.toEqual(firstSession);
  });
});

test.describe('Refused callbacks', { tag: ['@compose', '@idm'] }, () => {
  const luke = IDM_STUB_USERS.lukeSkywalker;

  const cookiesSetBy = async (response: Response) =>
    (await response.headersArray())
      .filter(({ name }) => name.toLowerCase() === 'set-cookie')
      .map(({ value }) => ({ name: value.split('=')[0], isCleared: /Max-Age=0/.test(value) }));

  const expectSignInStartedAgainWithNoSession = async (callback: Response, signInStartPath: string) => {
    expect({
      status: callback.status(),
      location: await callback.headerValue('location'),
      cookiesSet: await cookiesSetBy(callback),
    }).toEqual({
      status: 302,
      location: `${getRoutingProxyBaseUrl()}${signInStartPath}`,
      cookiesSet: [{ name: INS_SIGNIN_BINDING_COOKIE, isCleared: true }],
    });
  };

  test('Repeating a completed callback starts sign-in again, clearing the binding cookie and setting no session cookie', async ({
    pages,
    insPages,
  }) => {
    const signInStart = insPages.authNextSignInStart;
    const firstCallback = nextCallbackResponse(pages.page);
    await signInStart.open();
    await pages.idmStubSignIn.signInAs(luke.email);
    const completedCallback = await firstCallback;
    const completedCallbackUrl = completedCallback.url();
    await expectRedirectedToTheProxyRoot(completedCallback);

    const repeatedCallback = nextCallbackResponse(pages.page);
    await pages.page.goto(completedCallbackUrl);

    await expectSignInStartedAgainWithNoSession(await repeatedCallback, signInStart.path);
  });

  test('A callback from a browser without the binding cookie starts sign-in again, setting no session cookie', async ({
    pages,
    insPages,
  }) => {
    const signInStart = insPages.authNextSignInStart;
    await signInStart.open();
    await expect(pages.idmStubSignIn.heading).toBeVisible();
    await pages.page.context().clearCookies({ name: INS_SIGNIN_BINDING_COOKIE });

    const callback = nextCallbackResponse(pages.page);
    await pages.idmStubSignIn.signInAs(luke.email);

    await expectSignInStartedAgainWithNoSession(await callback, signInStart.path);
  });

  test('A callback carrying an error from IDM instead of a code starts sign-in again, clearing the binding cookie and setting no session cookie', async ({
    pages,
    insPages,
  }) => {
    const signInStart = insPages.authNextSignInStart;
    const authorizeRequest = pages.page.waitForRequest((request) => request.url().includes('/oidc/auth?'));
    await signInStart.open();
    const state = new URL((await authorizeRequest).url()).searchParams.get('state') ?? '';
    await expect(pages.idmStubSignIn.heading).toBeVisible();

    const callback = nextCallbackResponse(pages.page);
    await pages.page.goto(`${getRoutingProxyBaseUrl()}${callbackPath}?${new URLSearchParams({ error: 'access_denied', state })}`);

    await expectSignInStartedAgainWithNoSession(await callback, signInStart.path);
  });

  test('Signing in for an organisation where Luke has no approved role answers 403 with the refusal page offering another organisation, clearing the binding cookie and setting no session cookie', async ({
    pages,
    insPages,
  }) => {
    const signInStart = insPages.authNextSignInStart;
    const accessRefusedPage = insPages.authNextAccessRefused;
    const callback = nextCallbackResponse(pages.page);
    await signInStart.open({ relationshipId: luke.organisationWithOnlyAPendingRole.relationshipId });
    await pages.idmStubSignIn.signInAs(luke.email);

    const refused = await callback;
    expect({ status: refused.status(), cookiesSet: await cookiesSetBy(refused) }).toEqual({
      status: 403,
      cookiesSet: [{ name: INS_SIGNIN_BINDING_COOKIE, isCleared: true }],
    });
    await expect(accessRefusedPage.heading).toBeVisible();
    await expect(accessRefusedPage.btnChooseAnotherOrganisation).toHaveAttribute(
      'href',
      `${getRoutingProxyBaseUrl()}${signInStart.path}?forceReselection=true`,
    );
  });
});
