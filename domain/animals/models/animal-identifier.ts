/**
 * One animal-identifier unit on a species line — every unit, not just the
 * first.
 *
 * `answers` holds every answer the journey asks about the animal that the
 * event sends as a coded identifier, keyed by its GBN-AG animal-identifier
 * typeCode. The journey decides which answers a commodity is asked for and
 * which code each is sent under, so a new identifier needs no change here. The
 * horse name and the permanent address are not coded identifiers: they reach
 * the event as the animal's own name and its permanent location, and the API
 * shape and the stored shape differ only in how they model the address.
 */
export type AnimalIdentifierOf<Party> = {
  answers?: Record<string, string>;
  horseName?: string;
  permanentAddress?: Party;
};
