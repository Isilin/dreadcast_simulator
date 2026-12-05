import type { ItemSpot } from '@/domain';

/** Tabs of the catalogue panel: everything a build can take. */
export type CatalogueTab = 'equipment' | 'drugs' | 'implants' | 'titles';
/** What the catalogue lists: kits are reached from an equipment slot. */
export type CatalogueFilter = CatalogueTab | 'kits';

export const workbenchSlotLabels: Record<ItemSpot, string> = {
  head: 'Tête',
  chest: 'Torse',
  legs: 'Jambes',
  feet: 'Pieds',
  leftArm: 'Main gauche',
  rightArm: 'Main droite',
  secondary: 'Secondaire',
};

export const bodySlots: ItemSpot[] = ['head', 'chest', 'legs', 'feet'];
export const weaponSlots: ItemSpot[] = ['leftArm', 'rightArm', 'secondary'];

/** The slots in the order the board shows them: lists and shortcuts follow it. */
export const boardSlotOrder: ItemSpot[] = [...bodySlots, ...weaponSlots];

/** The slot after this one on the board, back to the first after the last. */
export const getNextSlot = (spot: ItemSpot): ItemSpot =>
  boardSlotOrder[(boardSlotOrder.indexOf(spot) + 1) % boardSlotOrder.length];

export const getCatalogueTab = (filter: CatalogueFilter): CatalogueTab =>
  filter === 'kits' ? 'equipment' : filter;

/** The catalogue lists what goes on the equipment slots of the board. */
export const targetsEquipmentSlot = (filter: CatalogueFilter): boolean =>
  filter === 'equipment' || filter === 'kits';

/**
 * Catalogue after an equipment slot gets the focus (click or drop): the
 * other tabs make way for the equipment, an open kit panel follows the slot.
 */
export const getFilterOnSpotFocus = (
  filter: CatalogueFilter,
): CatalogueFilter => (filter === 'kits' ? 'kits' : 'equipment');

export const getWorkspaceTitle = (catalogueFilter: CatalogueFilter): string =>
  catalogueFilter === 'kits' ? 'Gestion des kits' : "Poste d'équipement";
