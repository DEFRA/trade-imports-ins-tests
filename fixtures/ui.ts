import { randomUUID } from 'node:crypto';
import { test as base, expect, type APIRequestContext, type BrowserContext, type Page, type TestInfo } from '@playwright/test';
import {
  createInsAdministrationPages,
  createAnimalsPages,
  createGerminalProductsPages,
  createInsPages,
  createPlantsPages,
  createSharedPages,
  type InsAdministrationPages,
  type AnimalsPages,
  type GerminalProductsPages,
  type InsPages,
  type PlantsPages,
  type SharedPages,
} from '@page-objects';
import { JourneyContext } from '@flows/shared/journey-context';
import { AnimalsJourney } from '@flows/animals/journey';
import { AnimalsNotificationActions } from '@flows/animals/notification-actions';
import { AnimalsSeededJourney } from '@flows/animals/seeded-journey';
import { GerminalProductsJourney } from '@flows/animals/germinal-products-journey';
import { InsAdministrationNavigation } from '@flows/ins-administration/navigation';
import { InsJourney } from '@flows/ins/journey';
import { PlantsJourney } from '@flows/plants/journey';
import { PlantsNotificationActions } from '@flows/plants/notification-actions';
import { NotificationApiClient } from '@adapters/http/notification-api-client';
import { OTHER_ORGANISATION_ID } from '@adapters/http/organisation';
import { getPlantsBackendBaseUrl } from '@config/service-base-urls';
import { InsNotificationApiClient } from '@adapters/http/ins-notification-api-client';
import { ReferenceDataApiClient } from '@adapters/http/reference-data-api-client';
import { FrontendFormClient } from '@adapters/http/frontend-form-client';
import { authCookieNameFor, createWorkerAuthStates, stripToAuthCookie, type AuthStateFor } from '@fixtures/auth-state';
import { createFrontendSeedContext } from '@fixtures/seed-context';
import { getCdpProxy } from '@config/cdp-proxy';
import { baseUrlForDomain, domainFromSpecPath } from '@utils/playwright/domain-base-urls';
import { sessionReuseEnabled } from '@utils/playwright/session-reuse';
import { RecordTrackingAddressBookApiClient } from '@utils/address-book-cleanup';

const SESSION_MINT_TIMEOUT_MS = 120_000;

const domainOf = ({ file, project }: TestInfo) => domainFromSpecPath(file, project.testDir);

export interface AuthWorkerFixtures {
  authStateFor: AuthStateFor | undefined;
  frontendSeedContext: APIRequestContext;
}

export interface FreshSessionAfterSubmit<DomainPages> {
  reference: string;
  freshPages: DomainPages;
  freshSharedPages: SharedPages;
}

export interface FreshSessionOnDraft<DomainPages> {
  reference: string;
  freshPages: DomainPages;
}

export interface PageFixtures {
  pages: SharedPages;
  animalsPages: AnimalsPages;
  insAdministrationPages: InsAdministrationPages;
  germinalProductsPages: GerminalProductsPages;
  insPages: InsPages;
  plantsPages: PlantsPages;
  journeyContext: JourneyContext;
  animalsJourney: AnimalsJourney;
  animalsSeededJourney: AnimalsSeededJourney;
  animalsNotificationActions: AnimalsNotificationActions;
  germinalProductsJourney: GerminalProductsJourney;
  insAdministrationNavigation: InsAdministrationNavigation;
  insJourney: InsJourney;
  plantsJourney: PlantsJourney;
  plantsNotificationActions: PlantsNotificationActions;
  notificationApi: NotificationApiClient;
  otherOrganisationNotificationApi: NotificationApiClient;
  insNotificationApi: InsNotificationApiClient;
  otherOrganisationInsNotificationApi: InsNotificationApiClient;
  plantsNotificationApi: NotificationApiClient;
  otherOrganisationPlantsNotificationApi: NotificationApiClient;
  addressBookApi: RecordTrackingAddressBookApiClient;
  isolatedOrganisationAddressBookApi: RecordTrackingAddressBookApiClient;
  referenceDataApi: ReferenceDataApiClient;
  frontendForms: FrontendFormClient;
  externalRequest: APIRequestContext;
  openFreshSession: () => Promise<Page>;
  submitAnimalsNotificationThenOpenFreshSession: () => Promise<FreshSessionAfterSubmit<AnimalsPages>>;
  submitPlantsNotificationThenOpenFreshSession: () => Promise<FreshSessionAfterSubmit<PlantsPages>>;
  saveAnimalsOriginThenOpenFreshSession: () => Promise<FreshSessionOnDraft<AnimalsPages>>;
  savePlantsCommoditiesThenOpenFreshSession: () => Promise<FreshSessionOnDraft<PlantsPages>>;
  completeAnimalsNotificationThenOpenFreshSession: () => Promise<FreshSessionOnDraft<AnimalsPages>>;
  completePlantsNotificationThenOpenFreshSession: () => Promise<FreshSessionOnDraft<PlantsPages>>;
}

export const test = base.extend<PageFixtures, AuthWorkerFixtures>({
  authStateFor: [
    async ({ browser }, use, workerInfo) => {
      await use(sessionReuseEnabled() ? createWorkerAuthStates(browser, workerInfo) : undefined);
    },
    { scope: 'worker' },
  ],
  frontendSeedContext: [
    async ({ browser, authStateFor }, use, workerInfo) => {
      const context = await createFrontendSeedContext(browser, workerInfo, authStateFor);
      await use(context);
      await context.dispose();
    },
    { scope: 'worker', timeout: SESSION_MINT_TIMEOUT_MS },
  ],
  // eslint-disable-next-line no-empty-pattern
  baseURL: async ({}, use, testInfo) => {
    await use(baseUrlForDomain(domainOf(testInfo)));
  },
  storageState: [
    async ({ authStateFor }, use, testInfo) => {
      await use(authStateFor ? await authStateFor(domainOf(testInfo)) : undefined);
    },
    { scope: 'test', timeout: SESSION_MINT_TIMEOUT_MS },
  ],
  pages: async ({ page }, use) => {
    await use(createSharedPages(page));
  },
  animalsPages: async ({ page }, use) => {
    await use(createAnimalsPages(page));
  },
  insAdministrationPages: async ({ page }, use) => {
    await use(createInsAdministrationPages(page));
  },
  germinalProductsPages: async ({ page }, use) => {
    await use(createGerminalProductsPages(page));
  },
  insPages: async ({ page }, use) => {
    await use(createInsPages(page));
  },
  plantsPages: async ({ page }, use) => {
    await use(createPlantsPages(page));
  },
  // eslint-disable-next-line no-empty-pattern
  journeyContext: async ({}, use, testInfo) => {
    const journeyContext = new JourneyContext();
    await use(journeyContext);
    for (const referenceNumber of journeyContext.referenceNumbers) {
      testInfo.annotations.push({ type: 'Reference number', description: referenceNumber });
    }
  },
  animalsJourney: async ({ animalsPages, pages, journeyContext }, use) => {
    await use(new AnimalsJourney(animalsPages, pages, journeyContext));
  },
  animalsNotificationActions: async ({ animalsPages, pages, journeyContext }, use) => {
    await use(new AnimalsNotificationActions(animalsPages, pages, journeyContext));
  },
  germinalProductsJourney: async ({ germinalProductsPages, journeyContext }, use) => {
    await use(new GerminalProductsJourney(germinalProductsPages, journeyContext));
  },
  insAdministrationNavigation: async ({ insAdministrationPages }, use) => {
    await use(new InsAdministrationNavigation(insAdministrationPages));
  },
  insJourney: async ({ insPages }, use) => {
    await use(new InsJourney(insPages));
  },
  plantsJourney: async ({ plantsPages, journeyContext }, use) => {
    await use(new PlantsJourney(plantsPages, journeyContext));
  },
  plantsNotificationActions: async ({ plantsPages, pages }, use) => {
    await use(new PlantsNotificationActions(plantsPages, pages));
  },
  notificationApi: async ({ request }, use) => {
    await use(new NotificationApiClient(request));
  },
  otherOrganisationNotificationApi: async ({ request }, use) => {
    await use(new NotificationApiClient(request, { organisationId: OTHER_ORGANISATION_ID }));
  },
  insNotificationApi: async ({ request }, use) => {
    await use(new InsNotificationApiClient(request));
  },
  otherOrganisationInsNotificationApi: async ({ request }, use) => {
    await use(new InsNotificationApiClient(request, { organisationId: OTHER_ORGANISATION_ID }));
  },
  plantsNotificationApi: async ({ request }, use) => {
    await use(new NotificationApiClient(request, { baseUrl: getPlantsBackendBaseUrl() }));
  },
  otherOrganisationPlantsNotificationApi: async ({ request }, use) => {
    await use(
      new NotificationApiClient(request, {
        baseUrl: getPlantsBackendBaseUrl(),
        organisationId: OTHER_ORGANISATION_ID,
      }),
    );
  },
  addressBookApi: async ({ request }, use) => {
    const api = new RecordTrackingAddressBookApiClient(request);
    await use(api);
    await api.deleteTrackedRecordsOneByOne();
  },
  isolatedOrganisationAddressBookApi: async ({ request }, use) => {
    const api = new RecordTrackingAddressBookApiClient(request, { organisationId: `e2e-isolated-organisation-${randomUUID()}` });
    await use(api);
    await api.deleteTrackedRecordsOneByOne();
  },
  referenceDataApi: async ({ request }, use) => {
    await use(new ReferenceDataApiClient(request));
  },
  frontendForms: async ({ frontendSeedContext }, use) => {
    await use(new FrontendFormClient(frontendSeedContext));
  },
  openFreshSession: async ({ browser, page, proxy, ignoreHTTPSErrors }, use, testInfo) => {
    const domain = domainOf(testInfo);
    const baseURL = baseUrlForDomain(domain);
    const contexts: BrowserContext[] = [];
    await use(async () => {
      const storageState = stripToAuthCookie(await page.context().storageState(), baseURL, authCookieNameFor(domain, baseURL));
      const context = await browser.newContext({ baseURL, proxy, ignoreHTTPSErrors, storageState });
      contexts.push(context);
      return context.newPage();
    });
    await Promise.all(contexts.map((context) => context.close()));
  },
  submitAnimalsNotificationThenOpenFreshSession: async ({ animalsJourney, journeyContext, openFreshSession }, use) => {
    await use(async () => {
      await animalsJourney.submitNotification();
      const reference = journeyContext.referenceNumber;
      const freshPage = await openFreshSession();
      return { reference, freshPages: createAnimalsPages(freshPage), freshSharedPages: createSharedPages(freshPage) };
    });
  },
  submitPlantsNotificationThenOpenFreshSession: async ({ plantsJourney, addressBookApi, openFreshSession }, use) => {
    await use(async () => {
      const { reference } = await plantsJourney.completeNotification(addressBookApi);
      await plantsJourney.submitFromReview();
      const freshPage = await openFreshSession();
      return { reference, freshPages: createPlantsPages(freshPage), freshSharedPages: createSharedPages(freshPage) };
    });
  },
  saveAnimalsOriginThenOpenFreshSession: async ({ animalsJourney, openFreshSession }, use) => {
    await use(async () => {
      const reference = await animalsJourney.saveOrigin();
      const freshPage = await openFreshSession();
      return { reference, freshPages: createAnimalsPages(freshPage) };
    });
  },
  savePlantsCommoditiesThenOpenFreshSession: async ({ plantsJourney, openFreshSession }, use) => {
    await use(async () => {
      const reference = await plantsJourney.saveSeedPotatoLine();
      const freshPage = await openFreshSession();
      return { reference, freshPages: createPlantsPages(freshPage) };
    });
  },
  completeAnimalsNotificationThenOpenFreshSession: async ({ animalsSeededJourney, animalsPages, openFreshSession }, use) => {
    await use(async () => {
      const reference = await animalsSeededJourney.createDraftNotification();
      await animalsPages.notificationView.open(reference);
      const freshPage = await openFreshSession();
      return { reference, freshPages: createAnimalsPages(freshPage) };
    });
  },
  completePlantsNotificationThenOpenFreshSession: async ({ plantsJourney, addressBookApi, openFreshSession }, use) => {
    await use(async () => {
      const { reference } = await plantsJourney.completeNotification(addressBookApi);
      const freshPage = await openFreshSession();
      return { reference, freshPages: createPlantsPages(freshPage) };
    });
  },
  externalRequest: async ({ playwright }, use) => {
    const context = await playwright.request.newContext({ proxy: getCdpProxy() });
    await use(context);
    await context.dispose();
  },
  animalsSeededJourney: async ({ frontendForms, addressBookApi, journeyContext }, use) => {
    await use(new AnimalsSeededJourney(frontendForms, addressBookApi, journeyContext));
  },
});

export { expect };
