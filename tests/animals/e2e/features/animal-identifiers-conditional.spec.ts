import { ALL_COMMODITY_LINES, MANDATORY_COMMODITY_LINES } from '@domain/animals/constants/journey-commodity-line-answers';
import { commodityLines } from '@domain/animals/constants/commodity-lines';

import { test, expect } from '@fixtures';

test.describe('Animal identifiers — conditional identifier surface', { tag: '@duplicated-in-frontend' }, () => {
  test("a domestic cat's unit form asks for passport, microchip and tattoo, and its saved-animals table heads only those identifiers", async ({
    animalsJourney,
    animalsPages,
  }) => {
    await animalsJourney.toAnimalIdentificationWithCounts([{ species: commodityLines.domesticCat, animalCount: 2 }]);
    await expect(animalsPages.animalIdentification.enterDetailsCounterHeading(commodityLines.domesticCat, 1, 2)).toBeVisible();

    await expect(animalsPages.animalIdentification.passportNumber).toBeVisible();
    await expect(animalsPages.animalIdentification.microchip).toBeVisible();
    await expect(animalsPages.animalIdentification.tattoo).toBeVisible();
    await expect(animalsPages.animalIdentification.earTag).toBeHidden();
    await expect(animalsPages.animalIdentification.horseName).toBeHidden();

    const catCard = animalsPages.animalIdentification.speciesCard(commodityLines.domesticCat);
    await expect(animalsPages.animalIdentification.cardEntryLabels(catCard)).toHaveText(['Passport', 'Microchip or transponder', 'Tattoo']);

    const catLine = MANDATORY_COMMODITY_LINES.domesticCat;
    await animalsJourney.saveAnimalIdentifiers(catCard, catLine);

    await expect(animalsPages.animalIdentification.heading).toBeVisible();
    await expect(animalsPages.animalIdentification.cardColumnHeadings(catCard)).toHaveText([
      'Animal',
      'Passport',
      'Microchip or transponder',
      'Tattoo',
      'Actions',
    ]);
    const unitRow = animalsPages.animalIdentification.savedAnimalRow(catLine.species, 1);
    await expect(unitRow.getByRole('cell', { name: catLine.passportNumber, exact: true })).toBeVisible();
  });

  test('a commodity asked for additional details asks for description then identification details after its own identifiers and classification, refuses an over-long identification details value, and shows both saved values when the notification is reopened, while a cattle line keeps its passport and ear tag', async ({
    animalsJourney,
    animalsPages,
  }) => {
    const ostrichLine = ALL_COMMODITY_LINES.ostrich;
    await animalsJourney.toAnimalIdentificationWithCounts([
      { species: commodityLines.cattle, animalCount: 1 },
      { species: ostrichLine.species, animalCount: 1 },
    ]);
    const identification = animalsPages.animalIdentification;
    const referenceNumber = identification.referenceNumberFromUrl();

    await expect(identification.enterDetailsCounterHeading(commodityLines.cattle, 1, 1)).toBeVisible();
    await expect(identification.passportNumber).toBeVisible();
    await expect(identification.earTag).toBeVisible();
    await expect(identification.tattoo).toBeHidden();

    const ostrichCard = identification.speciesCard(ostrichLine.species);
    await expect(identification.cardEntryLabels(ostrichCard)).toHaveText([
      'Microchip or transponder',
      'Leg ring or band',
      'Mark or clip',
      'Unique code',
      'Classification',
      'Description',
      'Identification details',
    ]);

    const overLongValue = 'D'.repeat(59);
    await identification.cardIdentificationDetails(ostrichCard).fill(overLongValue);
    await identification.saveAndContinue.click();
    const lengthError = 'Identification details must be 58 characters or less';
    await expect(identification.errorSummaryLink(lengthError)).toBeVisible();
    await animalsJourney.saveAnimalIdentifiers(ostrichCard, ostrichLine);
    await identification.open(referenceNumber);

    await expect(identification.cardColumnHeadings(ostrichCard)).toHaveText([
      'Animal',
      'Microchip or transponder',
      'Leg ring or band',
      'Mark or clip',
      'Unique code',
      'Classification',
      'Description',
      'Identification details',
      'Actions',
    ]);
    const ostrichRow = identification.savedAnimalRow(ostrichLine.species, 1);
    await expect(ostrichRow.getByRole('cell', { name: ostrichLine.identificationDetails, exact: true })).toBeVisible();
    await expect(ostrichRow.getByRole('cell', { name: ostrichLine.description, exact: true })).toBeVisible();
    await expect(identification.removeButton(ostrichLine.species, 1)).toBeVisible();
  });

  test('a horse card is asked for a horse name and a donkey card on the same commodity code is not, while both are asked for a microchip and a passport', async ({
    animalsJourney,
    animalsPages,
  }) => {
    await animalsJourney.toAnimalIdentificationWithCounts([
      { species: commodityLines.horse, animalCount: 2 },
      { species: commodityLines.donkey, animalCount: 2 },
    ]);
    const identification = animalsPages.animalIdentification;
    const horseCard = identification.speciesCard(commodityLines.horse);
    const donkeyCard = identification.speciesCard(commodityLines.donkey);

    await expect(identification.cardMicrochip(horseCard)).toBeVisible();
    await expect(identification.cardPassport(horseCard)).toBeVisible();
    await expect(identification.cardHorseName(horseCard)).toBeVisible();

    await expect(identification.cardMicrochip(donkeyCard)).toBeVisible();
    await expect(identification.cardPassport(donkeyCard)).toBeVisible();
    await expect(identification.cardHorseName(donkeyCard)).toHaveCount(0);

    const donkeyLine = MANDATORY_COMMODITY_LINES.donkey;
    await animalsJourney.saveAnimalIdentifiers(donkeyCard, donkeyLine);
    await animalsJourney.saveAnimalIdentifiers(horseCard, MANDATORY_COMMODITY_LINES.horse);

    await expect(identification.cardColumnHeadings(donkeyCard)).toHaveText(['Animal', 'Passport', 'Microchip or transponder', 'Actions']);
    await expect(identification.cardColumnHeadings(horseCard)).toHaveText([
      'Animal',
      'Passport',
      'Microchip or transponder',
      'Horse name',
      'Actions',
    ]);

    const savedRow = identification.savedAnimalRow(commodityLines.donkey, 1);
    await expect(savedRow.getByRole('cell', { name: donkeyLine.passportNumber, exact: true })).toBeVisible();
  });

  test('a day-old-chick card asks for a flock ID, a classification dropdown of the six poultry values and a hatching date, and reads the classification back by its label and the date as d/m/yyyy text', async ({
    animalsJourney,
    animalsPages,
  }) => {
    const chickenLine = ALL_COMMODITY_LINES.chicken;
    await animalsJourney.toAnimalIdentificationWithCounts([{ species: chickenLine.species, animalCount: 1 }]);
    const identification = animalsPages.animalIdentification;
    const referenceNumber = identification.referenceNumberFromUrl();
    const chickenCard = identification.speciesCard(chickenLine.species);

    await expect(identification.cardEntryLabels(chickenCard)).toHaveText([
      'Flock ID',
      'Classification',
      'Description',
      'Identification details',
      'Hatching date',
    ]);
    await expect(identification.cardClassification(chickenCard).locator('option')).toHaveText([
      'Select a classification',
      'Broilers',
      'Grandparent',
      'Laying pullets',
      'Parents',
      'Pure line',
      'Others',
    ]);

    await animalsJourney.saveAnimalIdentifiers(chickenCard, chickenLine);
    await identification.open(referenceNumber);

    await expect(identification.cardColumnHeadings(chickenCard)).toHaveText([
      'Animal',
      'Flock ID',
      'Classification',
      'Description',
      'Identification details',
      'Hatching date',
      'Actions',
    ]);
    const chickenRow = identification.savedAnimalRow(chickenLine.species, 1);
    await expect(chickenRow.getByRole('cell', { name: 'Laying pullets', exact: true })).toBeVisible();
    await expect(chickenRow.getByRole('cell', { name: chickenLine.hatchingDate, exact: true })).toBeVisible();
  });

  test('a notification with no commodity line that asks for the identification page is sent to commodity selection', async ({
    animalsJourney,
    animalsPages,
  }) => {
    const referenceNumber = await animalsJourney.startNotification();
    await animalsPages.animalIdentification.open(referenceNumber);

    await expect(animalsPages.commoditySelection.heading).toBeVisible();
    await expect(animalsPages.animalIdentification.heading).toHaveCount(0);
  });
});
