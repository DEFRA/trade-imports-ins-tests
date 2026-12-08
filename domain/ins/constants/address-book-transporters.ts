import type { TransporterRequest } from '@adapters/http/address-book-api-client';
import { COMMERCIAL_TRANSPORTER_COUNTRY_CODE, transporterTypes } from '@domain/ins/constants/transporter-types';

export const ADDRESS_BOOK_COMMERCIAL_APPROVAL_NUMBER = 'NI/TA/RECORD/0001';

export function addressBookCommercialTransporterRequest(name: string): TransporterRequest {
  return {
    name,
    addressLine1: '7 Dockside Way',
    townOrCity: 'Belfast',
    postcode: 'BT1 1AA',
    countryCode: COMMERCIAL_TRANSPORTER_COUNTRY_CODE,
    phone: '+44 28 9000 1122',
    email: 'ops@dockside.example',
    type: transporterTypes.commercial,
    approvalNumber: ADDRESS_BOOK_COMMERCIAL_APPROVAL_NUMBER,
  };
}
