/**
 * One animal-identifier unit on a species line, as the backend stores it —
 * every unit, not just the first.
 *
 * The API shape and the stored shape carry the same answers and differ only in
 * how they model the permanent address, so the party type is a parameter.
 */
export type AnimalIdentifierOf<Party> = {
  microchip?: string;
  passport?: string;
  tattoo?: string;
  earTag?: string;
  identificationNumber?: string;
  flockId?: string;
  legRing?: string;
  markClip?: string;
  uniqueCode?: string;
  classification?: string;
  hatchingDate?: string;
  collectionDate?: string;
  productionDate?: string;
  horseName?: string;
  birdBreed?: string;
  eggMark?: string;
  identificationMark?: string;
  batchNumber?: string;
  identificationDetails?: string;
  description?: string;
  permanentAddress?: Party;
};
