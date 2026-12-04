import { randomUUID } from 'node:crypto';
import type { TransporterRequest } from '@adapters/http/address-book-api-client';
import { COMMERCIAL_TRANSPORTER_COUNTRY_CODE, transporterTypes } from '@domain/ins/constants/transporter-types';

export const transporters = {
  garciaLivestockTransport: {
    value: 'garcia-livestock-transport',
    display: 'García Livestock Transport SL',
    approvalNumber: 'ES-T2-45001294',
    addressLine1: '43 East Hague Extension',
    country: 'Switzerland',
  },
} as const;

export const SELECT_TRANSPORTER_ERROR = 'Select a transporter from the list';

export type Transporter = (typeof transporters)[keyof typeof transporters];

export const handTypedPrivateTransporter = (name: string) => ({
  name,
  addressLine1: '12 Rue des Fermes',
  townOrCity: 'Amiens',
  postalOrZipCode: '80000',
  country: 'France',
  telephoneNumber: '+33 3 22 55 01 44',
  emailAddress: 'jean.dupont@example.fr',
});

export const handTypedCommercialTransporter = {
  approvalNumber: 'NI/TA/2026/0041',
  name: 'Lough Neagh Livestock Haulage Ltd',
  addressLine1: '4 Shore Road',
  townOrCity: 'Antrim',
  postalOrZipCode: 'BT41 4LB',
  emailAddress: 'ops@loughneagh.example',
  telephoneNumber: '+44 28 9446 1200',
} as const;

/** Tests run in parallel and can start in the same millisecond, so the name takes a random part. */
export const uniquelyNamedCommercialTransporter = () => ({
  ...handTypedCommercialTransporter,
  name: `${handTypedCommercialTransporter.name} ${randomUUID().slice(0, 8)}`,
});

export const uniquelyNamedPrivateTransporter = () => handTypedPrivateTransporter(`Jean Dupont ${randomUUID().slice(0, 8)}`);

/** A transporter the address book can store, waiting for the name each test gives it. */
export const addressBookCommercialTransporter: Omit<TransporterRequest, 'name'> = {
  addressLine1: '7 Dockside Way',
  townOrCity: 'Belfast',
  postcode: 'BT1 1AA',
  countryCode: COMMERCIAL_TRANSPORTER_COUNTRY_CODE,
  phone: '+44 28 9000 1122',
  email: 'ops@crossservice.example',
  type: transporterTypes.commercial,
  approvalNumber: 'NI/TA/CROSS/0001',
};

export const TRANSPORTERS_A_PAGE = 8;
