import { Tabs } from '@base-ui/react/tabs';
import { useNavigate } from '@tanstack/react-router';

import type { BuildPersistenceState } from '../../model/persitence.hook';
import styles from './TabsBar.module.css';

import Routes from '@/utils/routes';

interface TabsBarProps {
  persistence: BuildPersistenceState;
}

const savedAtFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

export const TabsBar = ({ persistence }: TabsBarProps) => {
  const navigate = useNavigate();
  const {
    active,
    setActive,
    builds,
    slots,
    selectableSlots,
    storageMode,
    hasUnlimitedSlots,
    getBuildName,
    loadError,
    retryLoad,
    saveState,
    retrySaves,
  } = persistence;
  const nextFreeSlot = selectableSlots[selectableSlots.length - 1];

  const renderStatus = (slot: string) => {
    if (loadError) {
      return (
        <span role="alert" className={styles.error}>
          Builds non chargés : rien n’est sauvegardé.{' '}
          <button type="button" className={styles.retry} onClick={retryLoad}>
            Réessayer
          </button>
        </span>
      );
    }
    if (saveState.failedSlots.has(slot)) {
      return (
        <span role="alert" className={styles.error}>
          Non sauvegardé.{' '}
          <button type="button" className={styles.retry} onClick={retrySaves}>
            Réessayer
          </button>
        </span>
      );
    }
    const savedAt = builds[slot]?.savedAt;
    if (savedAt) {
      return `Enregistré le ${savedAtFormatter.format(new Date(savedAt))}`;
    }
    return <span className={styles.empty}>Pas encore enregistré</span>;
  };

  // What the + gives depends on the account: say it before the click.
  const addSlotLabel =
    storageMode === 'local'
      ? 'Nouveau build : connectez-vous pour en garder jusqu’à 5'
      : hasUnlimitedSlots
        ? 'Nouveau build'
        : 'Plus de 5 builds : réservé aux abonnés';

  const handleAddSlot = async () => {
    if (storageMode === 'local') {
      await navigate({ to: Routes.connection });
      return;
    }

    if (!hasUnlimitedSlots) {
      await navigate({ to: Routes.subscription });
      return;
    }

    // Le useMemo ajoute toujours un slot vide en fin de tableau pour les abonnés.
    // Il suffit d'y naviguer pour "créer" le slot suivant.
    const nextEmptySlot = slots[slots.length - 1];
    if (nextEmptySlot) {
      setActive(nextEmptySlot);
    }
  };

  return (
    <Tabs.Root value={active} onValueChange={setActive} className={styles.root}>
      <Tabs.List className={styles.tabList}>
        {slots.map((s) => (
          <Tabs.Tab
            key={s}
            value={s}
            disabled={!selectableSlots.includes(s)}
            title={
              selectableSlots.includes(s)
                ? getBuildName(s)
                : `Remplissez d’abord le build ${nextFreeSlot}`
            }
            className={
              active === s
                ? `${styles.tab} ${styles.active}`
                : `${styles.tab} ${styles.inactive}`
            }
          >
            {s}
          </Tabs.Tab>
        ))}
        <button
          type="button"
          className={styles.addTab}
          onClick={() => void handleAddSlot()}
          aria-label={addSlotLabel}
          title={addSlotLabel}
        >
          +
        </button>
      </Tabs.List>
      {slots.map((s) => (
        <Tabs.Panel key={s} value={s} className={styles.panel}>
          {renderStatus(s)}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
};
