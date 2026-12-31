export type SpeciesNamePair = {
  latinName: string;
  commonName: string | null;
};

export type CommodityLine = SpeciesNamePair & {
  searchTerm: string;
  commodityCode: string;
};

export const commodityCardTitle = (line: CommodityLine): string => line.commodityCode;

export const speciesBlockHeading = (line: CommodityLine): string => {
  const name = line.latinName.toLowerCase();
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
};

export const speciesLabel = (species: SpeciesNamePair): string =>
  species.commonName ? `${species.latinName} (${species.commonName})` : species.latinName;
