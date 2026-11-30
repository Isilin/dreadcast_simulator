import type { Drug } from '../../model/drug.types';

import { CatalogueModule } from '@/ui/CatalogueModule';
import { StatEffects } from '@/ui/StatEffects';

interface CatalogueDrugModuleProps {
  drug: Drug;
  isActive: boolean;
  /** Roving focus of the catalogue grid: 0 for the one stop, -1 otherwise. */
  tabIndex?: number;
  /** Position in the grid, for the arrow keys. */
  rovingIndex?: number;
  onActivate: () => void;
}

export const CatalogueDrugModule = ({
  drug,
  isActive,
  tabIndex,
  rovingIndex,
  onActivate,
}: CatalogueDrugModuleProps) => (
  <CatalogueModule
    id={`module-drug-catalogue-${drug.id}`}
    dragData={{ kind: 'drug', drug }}
    name={drug.name}
    detail={isActive ? 'Active' : 'Disponible'}
    image={drug.image}
    onClick={onActivate}
    tabIndex={tabIndex}
    rovingIndex={rovingIndex}
  >
    <StatEffects effects={drug.sideEffects} inline />
  </CatalogueModule>
);
