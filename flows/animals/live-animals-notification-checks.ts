import { expect } from '@playwright/test';
import type { CommodityLine } from '@domain/animals/constants/commodity-lines';
import { MANDATORY_ANSWERS } from '@domain/animals/constants/journey-options';
import { COMMODITY_TASK, ORIGIN_TASK } from '@domain/animals/constants/overview-tasks';
import type { AnimalsPages } from '@page-objects';

/** Opens the live animals notification `reference` from its dashboard and checks it still shows its Draft status and its origin and species answers. */
export async function expectLiveAnimalsNotificationUnchanged(
  animalsPages: AnimalsPages,
  reference: string,
  selectedSpecies: CommodityLine[],
): Promise<void> {
  await animalsPages.dashboard.open();
  await animalsPages.dashboard.searchForReference(reference);
  await expect(animalsPages.dashboard.notificationCard(reference)).toBeVisible();
  await expect(animalsPages.dashboard.cardStatusTag(reference)).toHaveText('Draft');
  await animalsPages.overview.open(reference);
  await expect(animalsPages.overview.taskStatus(ORIGIN_TASK)).toHaveText('Complete');
  await expect(animalsPages.overview.taskStatus(COMMODITY_TASK)).toHaveText('Complete');
  await animalsPages.originOfImport.open(reference);
  await expect(animalsPages.originOfImport.country.field).toHaveValue(MANDATORY_ANSWERS.countryCode.display);
  await animalsPages.commoditySelection.open(reference);
  for (const species of selectedSpecies) {
    await expect(animalsPages.commoditySelection.selectedSummary).toContainText(species.latinName);
  }
}
