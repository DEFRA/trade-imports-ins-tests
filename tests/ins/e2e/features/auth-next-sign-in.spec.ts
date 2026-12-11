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
