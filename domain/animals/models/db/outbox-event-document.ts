export type OutboxEventDocument = {
  _id: string;
  aggregateId: string;
  aggregateType: string;
  subType: string;
  aggregateVersion: number;
  eventType: string;
  timestamp: Date;
  data: GbnAgEventData;
  actor?: OutboxEventActor | null;
  statusChanges?: OutboxEventStatusChange[];
  metadata: {
    correlationId: string;
    schemaVersion: string;
    schemaUrl?: string;
  };
  _class?: string;
};

export type OutboxEventActor = {
  id: string | null;
  source: string | null;
  userType: string | null;
  displayName: string | null;
  organisationId: string | null;
  onBehalfOfOrganisationId: string | null;
};

export type OutboxEventStatusChange = {
  status: string;
  dateChanged: Date;
  actor?: OutboxEventActor | null;
};

export type GbnAgEventData = {
  $model: string;
  $type: string;
  exchangedDocument: GbnAgExchangedDocument;
  specifiedConsignment: GbnAgSpecifiedConsignment;
};

export type CodedValue = {
  value: string;
  urlId?: string;
  name?: string;
};

export type GbnAgExchangedDocument = {
  identifier: string;
  traderAssignedId?: string;
  notificationStatusCode?: string;
  versionId?: number;
  issueDateTime?: string;
  firstSignatoryAuthentication?: { includedClause: GbnAgClause[] };
  referenceDocument?: GbnAgReferencedDocument[];
};

const gbnAgExchangedDocumentKeyFlags = {
  identifier: true,
  traderAssignedId: true,
  notificationStatusCode: true,
  versionId: true,
  issueDateTime: true,
  firstSignatoryAuthentication: true,
  referenceDocument: true,
} satisfies Record<keyof GbnAgExchangedDocument, true>;

export const GBN_AG_EXCHANGED_DOCUMENT_KEYS = Object.keys(gbnAgExchangedDocumentKeyFlags);

export type GbnAgClause = {
  identifier: string;
  content?: string | null;
  urlId?: string | null;
};

export type GbnAgTradeParty = {
  identifier?: string;
  urlId?: string;
  name?: string;
  partyRoleCode?: CodedValue;
  partyTypeCode?: CodedValue[];
};

export type GbnAgTradeCountrySubDivision = {
  identifier?: string;
  urlId?: string;
  functionTypeCode?: { content: string };
};

export type GbnAgTradeCountry = {
  code?: CodedValue;
  subordinateTradeCountrySubDivision?: GbnAgTradeCountrySubDivision[] | null;
  regionOfOriginCode?: string | null;
};

export type GbnAgLogisticsLocation = {
  identifier?: string;
  urlId?: string;
  name?: string;
  typeCode?: string;
};

export type GbnAgReferencedDocument = {
  typeCode?: string;
  urlId?: string;
  identifier?: string;
  issueDateTime?: string;
};

export type GbnAgLogisticsTransportMovement = {
  modeCode?: number;
  transportContractRelatedReferencedDocument?: GbnAgReferencedDocument[];
};

export type GbnAgAnimalIdentifier = {
  typeCode: string;
  content: string;
  urlId?: string | null;
};

export type GbnAgTradeProductInstance = {
  name?: string;
  identifier?: GbnAgAnimalIdentifier[];
};

export type GbnAgTradeLineItem = {
  description?: string[];
  scientificName?: string;
  commonName?: string;
  specifiedLineTradeDelivery?: { productUnitQuantity: { content: number } }[];
  physicalReferencedLogisticsPackage?: { itemQuantity: number }[];
  individualTradeProductInstance?: GbnAgTradeProductInstance[];
};

export type GbnAgConsignmentItem = {
  includedTradeLineItem?: GbnAgTradeLineItem[];
};

export type GbnAgSpecifiedConsignment = {
  consignorParty?: GbnAgTradeParty;
  consigneeParty?: GbnAgTradeParty;
  despatchParty?: GbnAgTradeParty;
  deliveryParty?: GbnAgTradeParty;
  importer?: GbnAgTradeParty;
  carrier?: GbnAgTradeParty;
  originCountry?: GbnAgTradeCountry;
  unloadingBaseportLocation?: GbnAgLogisticsLocation;
  finalDestinationLocation?: GbnAgLogisticsLocation;
  mainCarriageLogisticsTransportMovement?: GbnAgLogisticsTransportMovement[];
  transitTradeCountry?: GbnAgTradeCountry[];
  isOrHasUnweanedAnimals?: boolean | null;
  includedConsignmentItem?: GbnAgConsignmentItem[];
};

export const EVENT_PREFIX = 'uk.gov.defra.imports.notification.';
export const NOTIFICATION_SUBMITTED = `${EVENT_PREFIX}NotificationSubmitted`;
export const NOTIFICATION_CREATED = `${EVENT_PREFIX}NotificationCreated`;
export const NOTIFICATION_EDITED = `${EVENT_PREFIX}NotificationEdited`;
export const NOTIFICATION_DELETED = `${EVENT_PREFIX}NotificationDeleted`;
export const NOTIFICATION_SUBMISSION_DELETED = `${EVENT_PREFIX}NotificationSubmissionDeleted`;
export const NOTIFICATION_AMENDMENT_REQUESTED = `${EVENT_PREFIX}NotificationAmendmentRequested`;
export const NOTIFICATION_AMENDMENT_CANCELLED = `${EVENT_PREFIX}NotificationAmendmentCancelled`;

export const aggregateIdFor = (referenceNumber: string): string => `Imports.Notification.GBN-AG.${referenceNumber}`;
