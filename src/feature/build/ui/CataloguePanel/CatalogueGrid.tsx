import {
  type CatalogueFilter,
  workbenchSlotLabels,
} from '../../model/workbench.types';
import styles from './CataloguePanel.module.css';

import type { ItemSpot } from '@/domain';
import { CatalogueDrugModule, type Drug } from '@/feature/drug';
import { CatalogueItem, type Item } from '@/feature/item';
import { CatalogueKitModule, type Kit } from '@/feature/kit';
import type { Prerequisite } from '@/feature/prerequisite';

interface CatalogueGridProps {
  activeItem: Item | null;
  activeSpot: ItemSpot;
  catalogueCount: number;
  catalogueFilter: CatalogueFilter;
  isCatalogueLoading: boolean;
  isCatalogueUnavailable: boolean;
  meetsPrerequisites: (prerequisites: Prerequisite[] | undefined) => boolean;
  /** Tech left on the active item: kits costing more are refused. */
  remainingTech: number;
  selectedDrugId: string | null;
  visibleDrugs: Drug[];
  visibleItems: Item[];
  visibleKits: Kit[];
  onActivateDrug: (drug: Drug) => void;
  onAddKit: (kit: Kit) => void;
  onEquip: (item: Item) => void;
}

export const CatalogueGrid = ({
  activeItem,
  activeSpot,
  catalogueCount,
  catalogueFilter,
  isCatalogueLoading,
  isCatalogueUnavailable,
  meetsPrerequisites,
  remainingTech,
  selectedDrugId,
  visibleDrugs,
  visibleItems,
  visibleKits,
  onActivateDrug,
  onAddKit,
  onEquip,
}: CatalogueGridProps) => (
  <div className={styles.grid}>
    {catalogueFilter === 'equipment'
      ? visibleItems.map((item) => (
          <CatalogueItem
            key={item.id}
            item={item}
            spotLabel={workbenchSlotLabels[activeSpot]}
            prerequisitesMet={meetsPrerequisites(item.prerequisites)}
            onEquip={onEquip}
          />
        ))
      : null}
    {catalogueFilter === 'drugs'
      ? visibleDrugs.map((drug) => (
          <CatalogueDrugModule
            key={drug.id}
            drug={drug}
            isActive={selectedDrugId === drug.id}
            onActivate={() => onActivateDrug(drug)}
          />
        ))
      : null}
    {catalogueFilter === 'kits'
      ? visibleKits.map((kit) => (
          <CatalogueKitModule
            key={kit.id}
            kit={kit}
            onAdd={() => onAddKit(kit)}
            disabled={!activeItem}
            remainingTech={remainingTech}
            prerequisitesMet={meetsPrerequisites(kit.prerequisites)}
          />
        ))
      : null}
    {isCatalogueLoading ? (
      <p className={styles.emptyState}>Chargement du catalogue...</p>
    ) : null}
    {isCatalogueUnavailable ? (
      <p className={styles.error} role="alert">
        Catalogue indisponible. Réessayez après le rétablissement du service de
        données.
      </p>
    ) : null}
    {!isCatalogueLoading && !isCatalogueUnavailable && catalogueCount === 0 ? (
      <p className={styles.emptyState}>
        Aucun élément ne correspond à ce filtre.
      </p>
    ) : null}
  </div>
);
