export const documentTypes = {
  itahc: 'ITAHC',
  veterinaryHealthCertificate: 'VETERINARY_HEALTH_CERTIFICATE',
} as const;

export type DocumentType = (typeof documentTypes)[keyof typeof documentTypes];

export const DOCUMENT_TYPE_SELECT_TEXT = 'Select one';

export const ITAHC_DOCUMENT_TYPE_LABEL = 'ITAHC (Intra Trade Animal Health Certificate)';

export const VETERINARY_CERTIFICATE_DOCUMENT_TYPE_LABEL = 'Other veterinary certificate / veterinary declaration';

export const OFFERED_DOCUMENT_TYPE_LABELS = [
  ITAHC_DOCUMENT_TYPE_LABEL,
  VETERINARY_CERTIFICATE_DOCUMENT_TYPE_LABEL,
  'Self-declaration',
  'Journey log',
  'Import permit / authorisation',
  'CITES permit/certificate',
  'Air waybill',
  'Sea waybill',
  'Rail waybill',
  'Bill of lading',
  'Commercial invoice',
  'Packing list / species list',
  'Other supporting documents',
];
