export const CONFIRMATION_HEADINGS = {
  outstanding: 'Before the consignment is imported',
  transporting: 'Transporting the consignment',
  viewOrAmend: 'How to view or amend this notification',
  help: 'Getting help',
} as const;

export const LIVE_ANIMALS_TRANSPORTING = {
  paragraphs: [
    'Tell the transporter that this consignment must go directly to the place of destination on entry to Great Britain.',
    'The animals or consignment may need to be inspected.',
    'If so, the animals must stay at the place of destination for either:',
  ],
  bullets: ['the time stated on the health certificate', '48 hours if no time is specified'],
} as const;
