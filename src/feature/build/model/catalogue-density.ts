import { useState } from 'react';

/** Cards with their picture, or one compact line per entry. */
export type CatalogueDensity = 'grid' | 'list';

const DENSITY_KEY = 'dreadcast.catalogue-density.v1';

export const readCatalogueDensity = (): CatalogueDensity => {
  try {
    return localStorage.getItem(DENSITY_KEY) === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
};

const writeCatalogueDensity = (density: CatalogueDensity) => {
  try {
    localStorage.setItem(DENSITY_KEY, density);
  } catch {
    // Private mode or storage full: the choice lasts until the next visit.
  }
};

/** The catalogue density, remembered across visits. */
export const useCatalogueDensity = () => {
  const [density, setDensity] =
    useState<CatalogueDensity>(readCatalogueDensity);
  const changeDensity = (next: CatalogueDensity) => {
    setDensity(next);
    writeCatalogueDensity(next);
  };
  return [density, changeDensity] as const;
};
