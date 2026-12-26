import { ShoppingListButton } from '../ShoppingListButton';
import styles from './WorkbenchWorkspace.module.css';

import { useImplantsState } from '@/feature/implant';
import {
  useTitleNames,
  useTitlesAvailable,
  useTitlesState,
} from '@/feature/title';

interface BuildExtrasProps {
  buildName: string;
  onOpenImplants: () => void;
  onOpenTitles: () => void;
}

const listOrNone = (names: string[]) =>
  names.length > 0 ? names.join(', ') : 'aucun';

/**
 * Implants and titles live in their catalogue tabs, out of the board: one
 * line under it says what the build has installed, and opens the tab. The
 * shopping list of its kits ends the line.
 */
export const BuildExtras = ({
  buildName,
  onOpenImplants,
  onOpenTitles,
}: BuildExtrasProps) => {
  const implants = useImplantsState();
  const titleIds = useTitlesState();
  const titleNames = useTitleNames();
  const hasTitles = useTitlesAvailable();

  const installedImplants = Object.entries(implants)
    .filter(([, level]) => level > 0)
    .map(([name, level]) => `${name} ${level}`);
  const titles = titleIds.map((id) => titleNames[id] ?? id);

  return (
    <div className={styles.extras}>
      <p className={styles.installed}>
        <button type="button" className={styles.extra} onClick={onOpenImplants}>
          <span className={styles.extraLabel}>Implants</span>{' '}
          {listOrNone(installedImplants)}
        </button>
        {/* No title in the catalogue: nothing to open, unless the build
            still carries some. */}
        {hasTitles || titles.length > 0 ? (
          <button type="button" className={styles.extra} onClick={onOpenTitles}>
            <span className={styles.extraLabel}>Titres</span>{' '}
            {listOrNone(titles)}
          </button>
        ) : null}
      </p>
      <ShoppingListButton buildName={buildName} />
    </div>
  );
};
