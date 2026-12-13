import { test, expect } from '@fixtures';
import { meansOfTransport } from '@domain/germinal-products/constants/means-of-transport';
import { expectInVisualOrder } from '@page-objects/shared/layout-checks';

const ARRIVAL_DETAILS_TASK = 'Arrival details';
const TRANSIT_COUNTRIES_TASK = 'Transit countries';
const TRANSPORT_DETAILS_TASK = 'Transport details';
const TRANSPORT_AND_ARRIVAL_SECTION = '3. Transport and arrival';

test.describe('Germinal products arrival details', () => {
  test('asks the five arrival questions in order, from arrival date to document reference', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    await germinalProductsJourney.toArrivalDetails();

    const arrival = germinalProductsPages.arrivalDetails;
    await expectInVisualOrder([
      arrival.arrivalDate,
      arrival.portOfEntry.field,
      arrival.meansOfTransport,
      arrival.transportIdentification,
      arrival.transportDocumentReference,
    ]);
  });

  for (const means of [meansOfTransport.railway, meansOfTransport.roadVehicle]) {
    test(`opens transit countries on Save and continue when the means of transport is ${means.display}`, async ({
      germinalProductsJourney,
      germinalProductsPages,
    }) => {
      await germinalProductsJourney.toArrivalDetails();
      await germinalProductsJourney.answerArrivalDetails(means);

      await expect(germinalProductsPages.transitedCountries.heading).toBeVisible();
    });
  }

  for (const means of [meansOfTransport.airplane, meansOfTransport.vessel]) {
    test(`opens the transporter list on Save and continue when the means of transport is ${means.display}`, async ({
      germinalProductsJourney,
      germinalProductsPages,
    }) => {
      await germinalProductsJourney.toArrivalDetails();
      await germinalProductsJourney.answerArrivalDetails(means);

      await expect(germinalProductsPages.transporter.heading).toBeVisible();
    });
  }

  test('lists Arrival details, Transit countries and Transport details in section 3 for a road journey and leaves Transit countries out for an air journey', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toArrivalDetails();
    await germinalProductsJourney.answerArrivalDetails(meansOfTransport.roadVehicle);
    await germinalProductsPages.overview.open(referenceNumber);

    const tasks = germinalProductsPages.overview.taskTitlesInSectionHeaded(TRANSPORT_AND_ARRIVAL_SECTION);
    await expect(tasks).toHaveText([ARRIVAL_DETAILS_TASK, TRANSIT_COUNTRIES_TASK, TRANSPORT_DETAILS_TASK]);
    await expect(germinalProductsPages.overview.taskStatus(TRANSIT_COUNTRIES_TASK)).toHaveText('To do');

    await germinalProductsPages.arrivalDetails.open(referenceNumber);
    await germinalProductsJourney.answerArrivalDetails(meansOfTransport.airplane);
    await germinalProductsPages.overview.open(referenceNumber);

    await expect(tasks).toHaveText([ARRIVAL_DETAILS_TASK, TRANSPORT_DETAILS_TASK]);
  });

  test('clears the transit countries saved for a road journey when arrival is saved by air, so the list is empty when road is chosen again', async ({
    germinalProductsJourney,
    germinalProductsPages,
  }) => {
    const referenceNumber = await germinalProductsJourney.toTransitCountries();
    const transit = germinalProductsPages.transitedCountries;
    await transit.addCountry('France');
    await transit.saveAndContinue.click();
    await germinalProductsPages.transporter.heading.waitFor();

    await germinalProductsPages.arrivalDetails.open(referenceNumber);
    await germinalProductsJourney.answerArrivalDetails(meansOfTransport.airplane);
    await germinalProductsPages.arrivalDetails.open(referenceNumber);
    await germinalProductsJourney.answerArrivalDetails(meansOfTransport.roadVehicle);

    await expect(transit.heading).toBeVisible();
    await expect(transit.addedCountries).toHaveCount(0);
  });
});
