import {
  canAffordKit,
  describeTechShortfall,
  formatTechShortfall,
} from '../../model/kit.rules';
import type { Kit } from '../../model/kit.types';

import { PrerequisiteWarning } from '@/feature/prerequisite';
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
  onAdd: () => void;
}

export const CatalogueKitModule = ({
  kit,
  disabled = false,
  remainingTech = Infinity,
  prerequisitesMet = true,
  onAdd,
}: CatalogueKitModuleProps) => {
  const isTooExpensive = !disabled && !canAffordKit(kit.tech, remainingTech);

  return (
    <CatalogueModule
      id={`module-kit-catalogue-${kit.id}`}
      dragData={{ kind: 'kit', kit }}
      name={kit.name}
      detail={`Tech ${kit.tech}`}
      note={isTooExpensive ? formatTechShortfall(remainingTech) : undefined}
      title={
        isTooExpensive
          ? describeTechShortfall(kit.tech, remainingTech)
          : undefined
      }
      onClick={onAdd}
      disabled={disabled || isTooExpensive}
      alert={
        prerequisitesMet ? null : (
          <PrerequisiteWarning prerequisites={kit.prerequisites} />
        )
      }
    >
      <StatEffects effects={kit.effects} />
    </CatalogueModule>
  );
};
