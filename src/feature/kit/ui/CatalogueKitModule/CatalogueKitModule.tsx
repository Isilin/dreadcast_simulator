import {
  canAffordKit,
  describeTechShortfall,
  formatDamageBonus,
  formatKitName,
  formatTechShortfall,
} from '../../model/kit.rules';
import type { Kit } from '../../model/kit.types';

import {
  PrerequisiteSummary,
  PrerequisiteWarning,
} from '@/feature/prerequisite';
import { CatalogueModule } from '@/ui/CatalogueModule';
import { StatEffects } from '@/ui/StatEffects';

interface CatalogueKitModuleProps {
  kit: Kit;
  /** No item on the active slot: nothing to put a kit on. */
  disabled?: boolean;
  /** Tech left on the active item; a kit costing more is refused. */
  remainingTech?: number;
  /** False shows a red warning with the missing prerequisites. */
  prerequisitesMet?: boolean;
  /** Roving focus of the catalogue grid: 0 for the one stop, -1 otherwise. */
  tabIndex?: number;
  /** Position in the grid, for the arrow keys. */
  rovingIndex?: number;
  /** Copies of this kit already on the item. */
  installedCount?: number;
  onAdd: () => void;
}

export const CatalogueKitModule = ({
  kit,
  disabled = false,
  remainingTech = Infinity,
  prerequisitesMet = true,
  tabIndex,
  rovingIndex,
  installedCount = 0,
  onAdd,
}: CatalogueKitModuleProps) => {
  const isTooExpensive = !disabled && !canAffordKit(kit.tech, remainingTech);

  return (
    <CatalogueModule
      id={`module-kit-catalogue-${kit.id}`}
      dragData={{ kind: 'kit', kit }}
      name={formatKitName(kit.name)}
      badge={installedCount > 0 ? `Posé ×${installedCount}` : undefined}
      detail={
        kit.damageBonus === 0
          ? `Tech ${kit.tech}`
          : `Tech ${kit.tech} · Dégâts ${formatDamageBonus(kit.damageBonus)}`
      }
      note={
        isTooExpensive
          ? formatTechShortfall(kit.tech, remainingTech)
          : undefined
      }
      title={
        isTooExpensive
          ? describeTechShortfall(kit.tech, remainingTech)
          : undefined
      }
      onClick={onAdd}
      tabIndex={tabIndex}
      rovingIndex={rovingIndex}
      disabled={disabled || isTooExpensive}
      alert={
        prerequisitesMet ? null : (
          <PrerequisiteWarning
            prerequisites={kit.prerequisites}
            tabIndex={-1}
          />
        )
      }
    >
      <StatEffects effects={kit.effects} />
      {/* Written on the card: the warning beside it is out of the tab order. */}
      {prerequisitesMet ? null : (
        <PrerequisiteSummary prerequisites={kit.prerequisites} />
      )}
    </CatalogueModule>
  );
};
