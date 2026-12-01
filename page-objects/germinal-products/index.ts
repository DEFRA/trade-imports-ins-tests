import { type Page } from '@playwright/test';
import { GerminalProductsDashboardPage } from '@page-objects/germinal-products/dashboard-page';
import { GerminalProductsOriginOfImportPage } from '@page-objects/germinal-products/origin-of-import-page';
import { GerminalProductsOverviewPage } from '@page-objects/germinal-products/overview-page';

export function createGerminalProductsPages(page: Page) {
  return {
    dashboard: new GerminalProductsDashboardPage(page),
    overview: new GerminalProductsOverviewPage(page),
    originOfImport: new GerminalProductsOriginOfImportPage(page),
  };
}

export type GerminalProductsPages = ReturnType<typeof createGerminalProductsPages>;
