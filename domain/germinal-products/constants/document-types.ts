export const documentTypes = {
  itahc: 'ITAHC',
  veterinaryHealthCertificate: 'VETERINARY_HEALTH_CERTIFICATE',
} as const;

export type DocumentType = (typeof documentTypes)[keyof typeof documentTypes];

export const DOCUMENT_TYPE_SELECT_TEXT = 'Select one';

export const ITAHC_DOCUMENT_TYPE_LABEL = 'ITAHC (Intra Trade Animal Health Certificate)';

export const OFFERED_DOCUMENT_TYPE_LABELS = [
  ITAHC_DOCUMENT_TYPE_LABEL,
  'Other veterinary certificate / veterinary declaration',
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

const DOCUMENT_TYPE_LABELS: Readonly<Record<string, string>> = {
  [documentTypes.itahc]: ITAHC_DOCUMENT_TYPE_LABEL,
};

export function documentTypeLabelOf(type: string): string {
  const label = DOCUMENT_TYPE_LABELS[type];
  if (!label) {
    throw new Error(`No label is known for the document type ${type}`);
  }
  return label;
}
