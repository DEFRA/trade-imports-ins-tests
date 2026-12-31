import { commodityLines, speciesLabel } from '@domain/animals/constants/commodity-lines';
import { test, expect } from '@fixtures';
import { CHICKEN_FLOCK_LINE } from '@domain/animals/constants/journey-commodity-line-answers';
import { MANDATORY_ANSWERS } from '@domain/animals/constants/journey-options';

const EAR_TAG_ONE_OVER_LIMIT = 'X'.repeat(59);

test.describe('Animal identification page', { tag: '@duplicated-in-frontend' }, () => {
  test.beforeEach(async ({ animalsJourney }) => {
    await animalsJourney.toAnimalIdentification();
  });

  test('renders the page controls', async ({ animalsPages }) => {
    await expect(animalsPages.animalIdentification.heading).toBeVisible();
    await expect(animalsPages.animalIdentification.earTag).toBeVisible();
    await expect(animalsPages.animalIdentification.passportNumber).toBeVisible();
    await expect(animalsPages.animalIdentification.saveAndAddAnother).toHaveCount(0);
    await expect(animalsPages.animalIdentification.saveAndContinue).toBeVisible();
  });

  test('leaves the ear tag and the passport number empty on load', async ({ animalsPages }) => {
    await expect(animalsPages.animalIdentification.earTag).toHaveValue('');
    await expect(animalsPages.animalIdentification.passportNumber).toHaveValue('');
  });

  test('accepts a valid ear tag', async ({ pages, animalsPages }) => {
    await animalsPages.animalIdentification.earTag.fill('UK123456789012');
    await animalsPages.animalIdentification.saveAndContinue.click();

    await expect(pages.page.getByRole('heading', { name: 'There is a problem' })).toHaveCount(0);
  });
});

test.describe('Animal identification sections and species cards', { tag: '@duplicated-in-frontend' }, () => {
  test.beforeEach(async ({ animalsJourney }) => {
    await animalsJourney.toAnimalIdentificationWithCounts([
      { species: commodityLines.cattle, animalCount: 2 },
      { species: commodityLines.bison, animalCount: 2 },
      { species: commodityLines.domesticCat, animalCount: 2 },
    ]);
  });

  test('summarises cattle in one row listing both species with their total, and the cat on its own row', async ({ animalsPages }) => {
    const { selectedCommodities } = animalsPages.animalIdentification;
    const { cattle, bison, domesticCat } = commodityLines;
    const cattleRow = selectedCommodities.rowFor(cattle);
    await expect(selectedCommodities.codeCell(cattleRow)).toHaveText(cattle.commodityCode);
    await expect(selectedCommodities.speciesCell(cattleRow)).toHaveText(`${speciesLabel(bison)}, ${speciesLabel(cattle)}`, {
      useInnerText: true,
    });
    await expect(selectedCommodities.countCell(cattleRow)).toHaveText('4');

    const catRow = selectedCommodities.rowFor(domesticCat);
    await expect(selectedCommodities.codeCell(catRow)).toHaveText(domesticCat.commodityCode);
    await expect(selectedCommodities.speciesCell(catRow)).toHaveText(speciesLabel(domesticCat));
    await expect(selectedCommodities.countCell(catRow)).toHaveText('2');
  });

  test('heads the Selected commodities columns Commodity code, Species, Number of animals and Actions', async ({ animalsPages }) => {
    await expect(animalsPages.animalIdentification.selectedCommodities.table.getByRole('columnheader')).toHaveText([
      'Commodity code',
      'Species',
      'Number of animals',
      'Actions',
    ]);
  });

  test('holds the cattle species cards under the 0102 section and the cat card under its own section, each in the order the species are listed for selection', async ({
    pages,
  }) => {
    const { cattle, bison, domesticCat } = commodityLines;
    await expect(pages.page.locator('main h2, main h3')).toHaveText([
      cattle.commodityCode,
      speciesLabel(bison),
      speciesLabel(cattle),
      domesticCat.commodityCode,
      speciesLabel(domesticCat),
    ]);
  });

  test("saves every card's typed animal when one card's Save and add another is pressed", async ({ pages, animalsPages }) => {
    const bosTaurus = animalsPages.animalIdentification.speciesCard(commodityLines.cattle);
    const bisonBison = animalsPages.animalIdentification.speciesCard(commodityLines.bison);
    await bosTaurus.getByLabel('Ear tag', { exact: true }).fill('UK000000000001');
    await bisonBison.getByLabel('Ear tag', { exact: true }).fill('UK000000000002');
    await bosTaurus.getByRole('button', { name: 'Save and add another' }).click();

    await expect(pages.page.getByRole('heading', { name: 'There is a problem' })).toHaveCount(0);
    await expect(animalsPages.animalIdentification.savedAnimalRow(commodityLines.cattle, 1)).toContainText('UK000000000001');
    await expect(animalsPages.animalIdentification.savedAnimalRow(commodityLines.bison, 1)).toContainText('UK000000000002');
    await expect(bosTaurus.getByLabel('Ear tag', { exact: true })).toHaveValue('');
    await expect(bisonBison.getByLabel('Ear tag', { exact: true })).toHaveValue('');
  });

  test("refuses another card's over-long ear tag on Save and add another, saving neither card and keeping both typed values", async ({
    animalsPages,
  }) => {
    const bosTaurus = animalsPages.animalIdentification.speciesCard(commodityLines.cattle);
    const bisonBison = animalsPages.animalIdentification.speciesCard(commodityLines.bison);
    await bosTaurus.getByLabel('Ear tag', { exact: true }).fill(EAR_TAG_ONE_OVER_LIMIT);
    await bisonBison.getByLabel('Ear tag', { exact: true }).fill('UK000000000002');
    await bisonBison.getByRole('button', { name: 'Save and add another' }).click();

    await expect(animalsPages.animalIdentification.errorSummaryLinks).toHaveText(['Ear tag must be 58 characters or less']);
    await expect(bosTaurus.getByLabel('Ear tag', { exact: true })).toHaveValue(EAR_TAG_ONE_OVER_LIMIT);
    await expect(bisonBison.getByLabel('Ear tag', { exact: true })).toHaveValue('UK000000000002');
    await expect(animalsPages.animalIdentification.savedAnimalRow(commodityLines.cattle, 1)).toHaveCount(0);
    await expect(animalsPages.animalIdentification.savedAnimalRow(commodityLines.bison, 1)).toHaveCount(0);
  });

  test('refuses a blank card on its own Save and add another beside a filled sibling, and focuses that card on the error link', async ({
    pages,
    animalsPages,
  }) => {
    const bosTaurus = animalsPages.animalIdentification.speciesCard(commodityLines.cattle);
    const bisonBison = animalsPages.animalIdentification.speciesCard(commodityLines.bison);
    await bosTaurus.getByLabel('Ear tag', { exact: true }).fill('UK000000000001');
    await bisonBison.getByRole('button', { name: 'Save and add another' }).click();

    await expect(pages.page.getByRole('heading', { name: 'There is a problem' })).toBeVisible();
    await expect(animalsPages.animalIdentification.errorSummaryLinks).toHaveText(['Enter at least one identifier for this animal']);
    await animalsPages.animalIdentification.errorSummaryLinks.click();
    await expect(bisonBison.getByLabel('Passport', { exact: true })).toBeFocused();
    await expect(animalsPages.animalIdentification.savedAnimalRow(commodityLines.bison, 1)).toHaveCount(0);
    await expect(bosTaurus.getByLabel('Ear tag', { exact: true })).toHaveValue('UK000000000001');
  });

  test('saves no animal and shows no error when Save and return to overview is pressed with every identifier blank', async ({
    pages,
    animalsPages,
  }) => {
    const { cattle } = commodityLines;
    await animalsPages.animalIdentification.saveAndReturnToOverview.click();

    await expect(animalsPages.overview.heading).toBeVisible();
    await expect(pages.page.getByRole('heading', { name: 'There is a problem' })).toHaveCount(0);

    await animalsPages.overview.task('Identification details').click();
    await expect(animalsPages.animalIdentification.enterDetailsCounterHeading(cattle, 1, 2)).toBeVisible();
    await expect(animalsPages.animalIdentification.savedAnimalRow(cattle, 1)).toHaveCount(0);
  });

  test('saves the card typed in when Enter is pressed in its field and stays on Identification details', async ({ animalsPages }) => {
    const { cattle } = commodityLines;
    const bosTaurus = animalsPages.animalIdentification.speciesCard(cattle);
    const earTag = bosTaurus.getByLabel('Ear tag', { exact: true });
    await earTag.fill('UK000000000001');
    await earTag.press('Enter');

    await expect(animalsPages.animalIdentification.heading).toBeVisible();
    await expect(animalsPages.animalIdentification.savedAnimalRow(cattle, 1)).toContainText('UK000000000001');
    await expect(animalsPages.animalIdentification.enterDetailsCounterHeading(cattle, 2, 2)).toBeVisible();
    await expect(earTag).toHaveValue('');
  });

  test('appends a second cattle animal to the cattle table when Enter is pressed after one is already saved, leaving the bison table unchanged', async ({
    animalsPages,
  }) => {
    const { cattle, bison } = commodityLines;
    const { animalIdentification } = animalsPages;
    const bosTaurus = animalIdentification.speciesCard(cattle);
    const bisonBison = animalIdentification.speciesCard(bison);
    await animalIdentification.cardEarTag(bosTaurus).fill('UK000000000001');
    await animalIdentification.cardSaveControl(bosTaurus).click();
    await expect(animalIdentification.savedAnimalRow(cattle, 1)).toContainText('UK000000000001');
    await animalIdentification.cardEarTag(bisonBison).fill('UK000000000002');
    await animalIdentification.cardSaveControl(bisonBison).click();
    await expect(animalIdentification.savedAnimalRow(bison, 1)).toContainText('UK000000000002');

    const cattleEarTag = animalIdentification.cardEarTag(bosTaurus);
    await cattleEarTag.fill('UK000000000003');
    await cattleEarTag.press('Enter');

    await expect(animalIdentification.savedAnimalsRows(cattle)).toHaveCount(2);
    await expect(animalIdentification.savedAnimalsRows(bison)).toHaveCount(1);
    await expect(animalIdentification.savedAnimalRow(cattle, 1)).toContainText('UK000000000001');
    await expect(animalIdentification.savedAnimalRow(cattle, 2)).toContainText('UK000000000003');
    await expect(animalIdentification.savedAnimalRow(bison, 1)).toContainText('UK000000000002');
  });

  test('leaves a species of more than one animal unsaved when Save and continue is pressed', async ({ animalsPages }) => {
    const { domesticCat } = commodityLines;
    await animalsPages.animalIdentification.speciesCard(domesticCat).getByLabel('Passport', { exact: true }).fill('UK123456789');
    await animalsPages.animalIdentification.saveAndContinue.click();
    await expect(animalsPages.additionalDetails.heading).toBeVisible();

    await animalsPages.additionalDetails.cancelAndReturnToOverview.click();
    await expect(animalsPages.overview.heading).toBeVisible();

    await animalsPages.overview.task('Identification details').click();
    const felisCatus = animalsPages.animalIdentification.speciesCard(domesticCat);
    await expect(animalsPages.animalIdentification.enterDetailsCounterHeading(domesticCat, 1, 2)).toBeVisible();
    await expect(felisCatus.getByLabel('Passport', { exact: true })).toHaveValue('');
  });

  test('returns from a summary row Change to Identification details listing the commodity added there', async ({ animalsPages }) => {
    const { cattle, bison, domesticCat } = commodityLines;
    await animalsPages.animalIdentification.selectedCommodities.changeLinkFor(cattle).click();
    await expect(animalsPages.commoditySelection.heading).toBeVisible();
    await expect(animalsPages.commoditySelection.selectedSummary).toContainText('3 selected');
    await expect(animalsPages.commoditySelection.speciesEntry(cattle)).toBeVisible();
    await expect(animalsPages.commoditySelection.speciesEntry(bison)).toBeVisible();
    await expect(animalsPages.commoditySelection.speciesEntry(domesticCat)).toBeVisible();

    await animalsPages.commoditySelection.searchAndCheckSpecies([commodityLines.raccoonDog]);
    await animalsPages.commoditySelection.saveAndContinue.click();

    await expect(animalsPages.animalIdentification.heading).toBeVisible();
    await expect(animalsPages.animalIdentification.selectedCommodities.bodyRows).toContainText([
      commodityLines.cattle.commodityCode,
      speciesLabel(commodityLines.domesticCat),
      speciesLabel(commodityLines.raccoonDog),
    ]);
  });

  test('returns from a summary row Change to Identification details listing only the commodities left after one is deselected', async ({
    animalsPages,
  }) => {
    await animalsPages.animalIdentification.selectedCommodities.changeLinkFor(commodityLines.domesticCat).click();
    await expect(animalsPages.commoditySelection.heading).toBeVisible();

    await animalsPages.commoditySelection.search(commodityLines.domesticCat.searchTerm);
    await animalsPages.commoditySelection.species(commodityLines.domesticCat).uncheck();
    await animalsPages.commoditySelection.saveAndContinue.click();

    await expect(animalsPages.animalIdentification.heading).toBeVisible();
    await expect(animalsPages.animalIdentification.selectedCommodities.bodyRows).toHaveCount(1);
    await expect(animalsPages.animalIdentification.selectedCommodities.rowFor(commodityLines.cattle)).toBeVisible();
  });
});

test.describe('Animal identification of a chicken flock identified once for its species', { tag: '@duplicated-in-frontend' }, () => {
  test('asks a flock of many chickens for one record under the species heading alone, and shows only that record once it is saved', async ({
    animalsJourney,
    animalsPages,
  }) => {
    const { chicken } = commodityLines;
    const { animalIdentification } = animalsPages;
    await animalsJourney.toAnimalIdentificationWithCounts([{ species: chicken, animalCount: CHICKEN_FLOCK_LINE.noOfAnimals }]);
    const chickenCard = animalIdentification.speciesCard(chicken);

    await expect(chickenCard.getByRole('heading')).toHaveText([speciesLabel(chicken)]);
    await expect(animalIdentification.cardEntryLabels(chickenCard)).toHaveText([
      'Flock ID',
      'Classification',
      'Description',
      'Identification details',
      'Hatching date',
    ]);
    await expect(animalIdentification.cardSaveControl(chickenCard)).toHaveCount(0);

    await animalIdentification.cardFlockId(chickenCard).fill(CHICKEN_FLOCK_LINE.flockId);
    await animalIdentification.saveAndReturnToOverview.click();
    await animalsPages.overview.task('Identification details').click();

    await expect(animalIdentification.savedAnimalsRows(chicken)).toHaveCount(1);
    await expect(animalIdentification.savedAnimalRow(chicken, 1)).toContainText(CHICKEN_FLOCK_LINE.flockId);
    await expect(animalIdentification.cardEntryLabels(chickenCard)).toHaveCount(0);
  });

  test('continues from the review to the declaration once a flock of many chickens has one flock ID', async ({
    animalsJourney,
    animalsPages,
  }) => {
    test.slow();
    await animalsJourney.toReview({ ...MANDATORY_ANSWERS, commodityLines: [CHICKEN_FLOCK_LINE] });

    await animalsPages.notificationView.continueButton.click();

    await expect(animalsPages.declaration.heading).toBeVisible();
  });
});
