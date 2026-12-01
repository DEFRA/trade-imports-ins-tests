import { MANDATORY_ANSWERS, type OriginOptions } from '@domain/animals/constants/journey-options';
import { DEFAULT_REGION_CODE } from '@domain/animals/constants/origin-page';
import type { AnimalsOriginOfImportPage } from '@page-objects/animals/origin-of-import-page';

/** Answers the origin page's questions, from the mandatory answers unless `options` say otherwise, and leaves the page unsaved. */
export async function fillOriginOfImportPage(originOfImport: AnimalsOriginOfImportPage, options: OriginOptions = {}): Promise<void> {
  await originOfImport.country.choose((options.countryCode ?? MANDATORY_ANSWERS.countryCode).display);
  const requiresRegionCode = options.requiresRegionCode ?? MANDATORY_ANSWERS.requiresRegionCode;
  await originOfImport.radioRequiresOriginCode(requiresRegionCode).check();
  if (requiresRegionCode === 'Yes') {
    await originOfImport.regionCode.fill(options.regionCode ?? DEFAULT_REGION_CODE);
  }
  if (options.internalReference) {
    await originOfImport.internalReference.fill(options.internalReference);
  }
}

/** Saves the origin page as it stands and continues. */
export async function saveOriginOfImportPage(originOfImport: AnimalsOriginOfImportPage): Promise<void> {
  await originOfImport.saveAndContinue.click();
}

/** Answers the origin page's questions as `fillOriginOfImportPage` does, then saves and continues. */
export async function answerOriginOfImportPage(originOfImport: AnimalsOriginOfImportPage, options: OriginOptions = {}): Promise<void> {
  await fillOriginOfImportPage(originOfImport, options);
  await saveOriginOfImportPage(originOfImport);
}
