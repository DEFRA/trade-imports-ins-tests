export const documentTypes = {
  itahc: 'ITAHC',
} as const;

export type DocumentType = (typeof documentTypes)[keyof typeof documentTypes];
