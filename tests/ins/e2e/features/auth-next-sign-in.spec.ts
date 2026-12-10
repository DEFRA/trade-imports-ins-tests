import { test, expect } from '@fixtures';
import { COLD_START } from '@fixtures/auth-state';
import { getRoutingProxyBaseUrl } from '@config/service-base-urls';
import { IDM_STUB_USERS } from '@domain/ins/constants/idm-stub-users';

test.use({ storageState: COLD_START });

test.describe('Signing in through the INS auth service', { tag: ['@compose', '@idm'] }, () => {
  test('Luke signs in through the routing proxy and returns to it holding the session cookie and no binding cookie', async ({
    pages,
    insPages,
  }) => {
    const routingProxyBaseUrl = getRoutingProxyBaseUrl();

    await insPages.authNextSignIn.open();
    await insPages.idmStubSignIn.signInAs(IDM_STUB_USERS.lukeSkywalker.email);

    await expect(pages.page).toHaveURL(`${routingProxyBaseUrl}/`);
    const cookies = await pages.page.context().cookies(routingProxyBaseUrl);
    const session = cookies.find(({ name }) => name === '__Host-ins-session');
    expect(cookies.map(({ name }) => name)).not.toContain('__Host-ins-signin-binding');
    expect(session).toMatchObject({ path: '/', secure: true, httpOnly: true, sameSite: 'Lax' });
    expect(session?.value).toMatch(/^1\.[\w-]+$/);
  });
});
