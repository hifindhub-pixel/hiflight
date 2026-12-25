// Lien entre la barre de recherche principale et Altaïr quand le client choisit un pays entier.
export const COUNTRY_SEARCH = "hiflight:country-search";
export type CountrySearch = { origin: string; originName: string; country: string; countryName: string; date?: string; stay?: string; direct?: boolean; oneWay?: boolean };
