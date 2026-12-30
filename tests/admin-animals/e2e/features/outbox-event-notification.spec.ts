import { MANDATORY_COMMODITY_LINES } from '@domain/animals/constants/journey-commodity-line-answers';
import { storedNotification } from '@adapters/db/animals-backend-notification';
import { notificationStatuses } from '@domain/animals/models/api/notification-status';
import { test, expect } from '@fixtures';
import { ALL_ANSWERS as answers, CPH_NUMBER, MANDATORY_ANSWERS } from '@domain/animals/constants/journey-options';
import { ALL_COMMODITY_LINES } from '@domain/animals/constants/journey-commodity-line-answers';
import { countryCodes } from '@domain/animals/constants/country-codes';
import { aggregateIdFor, GBN_AG_EXCHANGED_DOCUMENT_KEYS, NOTIFICATION_SUBMITTED } from '@domain/animals/models/db/outbox-event-document';
import { withOutbox } from '@adapters/db/animals-backend-outbox';
import { actorWithNullableFields, EXPECTED_ACTOR } from '@flows/animals/outbox-actor';
import { yesNoValues } from '@domain/shared/constants/yes-no-values';
import { skipUnlessComposeEnvironment } from '@utils/playwright/environment';

const LIVE_BOVINE_LINE_DESCRIPTION = 'Live bovine animals';
const SUBDIVISION_FUNCTION_TYPE_CODE = '106';
const VETERINARY_CERTIFICATE_TYPE_CODE = '853';
const ANIMAL_IDENTIFIER_TYPES = 'https://codelists.tbc.defra.gov.uk/animal_identifier_types';
const GBN_AG_DOCUMENT_TYPES = 'https://refdata.tbc.defra.gov.uk/gbn-ag-document-types';
const ROAD_CONSIGNMENT_NOTE_TYPE_CODE = '730';

test.describe('Notification outbox event', { tag: '@mongodb' }, () => {
  test.beforeEach(() => {
    skipUnlessComposeEnvironment('outbox assertions read Mongo directly, which only the compose stack exposes');
  });

  test('records a NotificationSubmitted outbox event on UI submission', async ({ animalsJourney, journeyContext }) => {
    test.slow();
    await animalsJourney.submitNotification({ ...answers, unweanedAnimals: yesNoValues.yes });
    const referenceNumber = journeyContext.referenceNumber;
    const aggregateId = aggregateIdFor(referenceNumber);
    const [cowLine] = answers.commodityLines;

    const doc = await withOutbox((outbox) => outbox.singleEventOf(referenceNumber, NOTIFICATION_SUBMITTED));
    const data = doc.data;
    const statusChanges = doc.statusChanges ?? [];

    expect(doc._id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    expect(doc.aggregateId).toBe(aggregateId);
    expect(doc.aggregateType).toBe('Notification');
    expect(doc.subType).toBe('GBN-AG');
    expect(doc.timestamp).toBeInstanceOf(Date);
    expect(doc.metadata.schemaVersion).toBe('1.0.0');
    expect(doc.metadata.correlationId).toBeDefined();
    expect(data.$model).toBe('defra/certificate-internal/1');
    expect(data.$type).toBe('gbn-ag');
    expect(data.exchangedDocument.identifier).toBe(referenceNumber);
    expect(data.exchangedDocument.notificationStatusCode).toBe(notificationStatuses.submitted);
    expect(data.exchangedDocument.referenceDocument).toEqual([
      {
        typeCode: VETERINARY_CERTIFICATE_TYPE_CODE,
        urlId: GBN_AG_DOCUMENT_TYPES,
        identifier: answers.accompanyingDocument.reference,
        issueDateTime: '2026-01-03',
      },
    ]);
    expect(data.exchangedDocument.firstSignatoryAuthentication?.includedClause).toEqual([
      { identifier: 'PURPOSE', content: 'INTERNAL_MARKET', urlId: 'https://refdata.tbc.defra.gov.uk/gbn-ag-purposes' },
      {
        identifier: 'INTERNAL_MARKET_PURPOSE',
        content: 'BREEDING',
        urlId: 'https://refdata.tbc.defra.gov.uk/gbn-ag-internal-market-purposes',
      },
      {
        identifier: 'GOODS_CERTIFIED_AS',
        content: 'SLAUGHTER',
        urlId: 'https://refdata.tbc.defra.gov.uk/gbn-ag-goods-certified-as',
      },
    ]);
    expect(Object.keys(data.exchangedDocument).sort()).toEqual([...GBN_AG_EXCHANGED_DOCUMENT_KEYS].sort());
    expect(data.specifiedConsignment.consignorParty?.name).toBe(answers.parties.consignor);
    expect(data.specifiedConsignment.originCountry?.code?.value).toBe(answers.countryCode.value);
    expect(data.specifiedConsignment.unloadingBaseportLocation?.identifier).toBe(answers.pointOfEntry.value);
    expect(data.specifiedConsignment.includedConsignmentItem).toHaveLength(1);
    const originCountry = data.specifiedConsignment.originCountry;
    expect(originCountry?.regionOfOriginCode).toBe(`${answers.countryCode.value}-${answers.regionCode}`);
    expect(originCountry).not.toHaveProperty('subordinateTradeCountrySubDivision');
    expect(data.specifiedConsignment.finalDestinationLocation?.identifier).toBe(CPH_NUMBER);
    expect(data.specifiedConsignment.finalDestinationLocation?.urlId).toBe('https://refdata.tbc.defra.gov.uk/cph_number');
    const transitCountries = data.specifiedConsignment.transitTradeCountry ?? [];
    expect(transitCountries).toHaveLength(2);
    expect(transitCountries[0].code?.value).toBe(answers.transitedCountries[0].value);
    expect(transitCountries[1].code?.value).toBe(answers.transitedCountries[1].value);
    for (const transitCountry of transitCountries) {
      expect(transitCountry).not.toHaveProperty('subordinateTradeCountrySubDivision');
      expect(transitCountry).not.toHaveProperty('regionOfOriginCode');
    }
    expect(data.specifiedConsignment.isOrHasUnweanedAnimals).toBe(true);
    const [movement] = data.specifiedConsignment.mainCarriageLogisticsTransportMovement ?? [];
    const [transportDocument] = movement.transportContractRelatedReferencedDocument ?? [];
    expect(transportDocument.typeCode).toBe(ROAD_CONSIGNMENT_NOTE_TYPE_CODE);
    expect(transportDocument.urlId).toBe(GBN_AG_DOCUMENT_TYPES);
    expect(transportDocument.identifier).toBe(answers.transportDocumentReference);
    const tradeLines = data.specifiedConsignment.includedConsignmentItem?.[0].includedTradeLineItem ?? [];
    expect(tradeLines).toHaveLength(1);
    const [line] = tradeLines;
    expect(line.description).toEqual([LIVE_BOVINE_LINE_DESCRIPTION]);
    expect(line.commonName).toBe(cowLine.species.commonName);
    expect(line.scientificName).toBe(cowLine.species.latinName);
    expect(line.specifiedLineTradeDelivery?.[0].productUnitQuantity.content).toBe(cowLine.noOfAnimals);
    expect(line.physicalReferencedLogisticsPackage?.[0].itemQuantity).toBe(cowLine.noOfPackages);
    const animals = line.individualTradeProductInstance ?? [];
    expect(animals).toHaveLength(1);
    expect(animals[0].identifier).toEqual([
      { typeCode: 'EAR_TAG', content: cowLine.earTag, urlId: ANIMAL_IDENTIFIER_TYPES },
      { typeCode: 'PASSPORT', content: cowLine.passportNumber, urlId: ANIMAL_IDENTIFIER_TYPES },
      { typeCode: 'IDENTIFICATION_NUMBER', content: cowLine.identificationNumber, urlId: ANIMAL_IDENTIFIER_TYPES },
    ]);
    expect(actorWithNullableFields(doc.actor)).toEqual(EXPECTED_ACTOR);
    expect(statusChanges).toHaveLength(2);
    expect(statusChanges[0].status).toBe(notificationStatuses.draft);
    expect(statusChanges[0].dateChanged).toEqual(expect.any(Date));
    expect(statusChanges[1].status).toBe(notificationStatuses.submitted);
    expect(statusChanges[1].dateChanged).toEqual(expect.any(Date));
    expect(actorWithNullableFields(statusChanges[1].actor)).toEqual(EXPECTED_ACTOR);
  });

  test('stores a species line of 3,000,000,000 animals as entered and publishes that count as the trade line quantity', async ({
    animalsJourney,
    journeyContext,
  }) => {
    test.slow();
    const animalCount = 3_000_000_000;
    await animalsJourney.submitNotification({
      ...MANDATORY_ANSWERS,
      commodityLines: [{ ...MANDATORY_COMMODITY_LINES.cattle, noOfAnimals: animalCount }],
    });
    const referenceNumber = journeyContext.referenceNumber;

    const doc = await withOutbox((outbox) => outbox.singleEventOf(referenceNumber, NOTIFICATION_SUBMITTED));
    const [tradeLine] = doc.data.specifiedConsignment.includedConsignmentItem?.[0].includedTradeLineItem ?? [];
    expect(tradeLine.specifiedLineTradeDelivery?.[0].productUnitQuantity.content).toBe(animalCount);

    const document = await storedNotification(referenceNumber);
    expect(document.notification.commodities[0].species[0].noOfAnimals).toBe(animalCount);
  });

  test("carries a day-old-chick animal's flock ID, classification, free-text answers and hatching date on the NotificationSubmitted event", async ({
    animalsJourney,
    journeyContext,
  }) => {
    test.slow();
    const chickenLine = ALL_COMMODITY_LINES.chicken;
    await animalsJourney.submitNotification({ ...answers, commodityLines: [chickenLine] });

    const doc = await withOutbox((outbox) => outbox.singleEventOf(journeyContext.referenceNumber, NOTIFICATION_SUBMITTED));
    const line = doc.data.specifiedConsignment.includedConsignmentItem[0].includedTradeLineItem[0];
    const animals = line.individualTradeProductInstance ?? [];

    expect(animals).toHaveLength(1);
    expect(animals[0].identifier).toEqual([
      { typeCode: 'FLOCK_ID', content: chickenLine.flockId, urlId: ANIMAL_IDENTIFIER_TYPES },
      { typeCode: 'CLASSIFICATION', content: chickenLine.classification, urlId: ANIMAL_IDENTIFIER_TYPES },
      { typeCode: 'DESCRIPTION', content: chickenLine.description, urlId: ANIMAL_IDENTIFIER_TYPES },
      { typeCode: 'IDENTIFICATION_DETAILS', content: chickenLine.identificationDetails, urlId: ANIMAL_IDENTIFIER_TYPES },
      { typeCode: 'HATCHING_DATE', content: '2026-03-27', urlId: ANIMAL_IDENTIFIER_TYPES },
    ]);
  });

  test('carries a country subdivision and the region of origin code separately on the NotificationSubmitted event', async ({
    animalsJourney,
    journeyContext,
  }) => {
    test.slow();
    await animalsJourney.submitNotification({
      ...MANDATORY_ANSWERS,
      countryCode: countryCodes.subdivisions.canaryIslands,
      requiresRegionCode: answers.requiresRegionCode,
      regionCode: answers.regionCode,
    });

    const doc = await withOutbox((outbox) => outbox.singleEventOf(journeyContext.referenceNumber, NOTIFICATION_SUBMITTED));
    const originCountry = doc.data.specifiedConsignment.originCountry;
    expect(originCountry?.code?.value).toBe('ES');
    expect(originCountry?.subordinateTradeCountrySubDivision).toEqual([
      {
        identifier: 'ES-CN',
        urlId: 'https://refdata.tbc.defra.gov.uk/country_subdivisions',
        functionTypeCode: { content: SUBDIVISION_FUNCTION_TYPE_CODE },
      },
    ]);
    expect(originCountry?.regionOfOriginCode).toBe(`ES-${answers.regionCode}`);
  });

  test('references a scanned accompanying document on the NotificationSubmitted event, coded from the document-type codelist', async ({
    animalsJourney,
    journeyContext,
  }) => {
    test.slow();
    const documentReference = `PWREF${Date.now()}`;
    await animalsJourney.submitNotification({
      ...MANDATORY_ANSWERS,
      accompanyingDocument: { ...answers.accompanyingDocument, reference: documentReference },
    });
    const doc = await withOutbox((outbox) => outbox.singleEventOf(journeyContext.referenceNumber, NOTIFICATION_SUBMITTED));

    expect(doc.data.exchangedDocument.referenceDocument).toEqual([
      {
        typeCode: VETERINARY_CERTIFICATE_TYPE_CODE,
        urlId: GBN_AG_DOCUMENT_TYPES,
        identifier: documentReference,
        issueDateTime: '2026-01-03',
      },
    ]);
  });
});
