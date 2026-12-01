import { Tabs } from '@base-ui/react/tabs';
import { useNavigate } from '@tanstack/react-router';

import type { BuildPersistenceState } from '../../model/persitence.hook';
import { getDefaultBuildName } from '../../services/persistence.service';
import styles from './TabsBar.module.css';

import Routes from '@/utils/routes';

interface TabsBarProps {
  persistence: BuildPersistenceState;
}

const savedAtFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'short',
  timeStyle: 'short',
});
const savedTimeFormatter = new Intl.DateTimeFormat('fr-FR', {
  timeStyle: 'short',
});
const savedDayFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: '2-digit',
});

/** The hour for a save made today, the day otherwise: fits a phone row. */
const formatShortSavedAt = (date: Date) =>
  date.toDateString() === new Date().toDateString()
    ? savedTimeFormatter.format(date)
    : savedDayFormatter.format(date);

export const TabsBar = ({ persistence }: TabsBarProps) => {
  const navigate = useNavigate();
  const {
    active,
    setActive,
    builds,
    slots,
    selectableSlots,
    storageMode,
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
      const date = new Date(savedAt);
      return (
        <>
          <span className={styles.long}>
            Enregistré le {savedAtFormatter.format(date)}
          </span>
          <span className={styles.short}>
            Enregistré {formatShortSavedAt(date)}
          </span>
        </>
      );
    }
    return (
      <span className={styles.empty}>
        <span className={styles.long}>Pas encore enregistré</span>
        <span className={styles.short}>Non enregistré</span>
      </span>
    );
  };

  // The next free slot, while it has no build yet: the + opens it.
  const openSlot =
    nextFreeSlot && !builds[nextFreeSlot] ? nextFreeSlot : undefined;

  // What the + gives depends on the account: say it before the click.
  const addSlotLabel =
    storageMode === 'local'
      ? 'Nouveau build : connectez-vous pour en garder jusqu’à 5'
      : openSlot
        ? 'Nouveau build'
        : 'Plus de 5 builds : réservé aux abonnés';

  const handleAddSlot = async () => {
    if (storageMode === 'local') {
      await navigate({
        to: Routes.connection,
        search: { redirect: Routes.home },
      });
      return;
    }

    // Opening the empty slot is what creates the build: the first edit
    // saves it. Subscribers always have one; members, until their 5th.
    if (openSlot) {
      setActive(openSlot);
      return;
    }

    await navigate({ to: Routes.subscription });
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
            <span className={styles.tabNumber}>{s}</span>
            {/* A name of its own reads better than "Build 2" next to a 2. */}
            {selectableSlots.includes(s) &&
            getBuildName(s) !== getDefaultBuildName(s) ? (
              <span className={styles.tabName}>{getBuildName(s)}</span>
            ) : null}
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
        // A status line, not content to reach: out of the Tab order.
        <Tabs.Panel key={s} value={s} className={styles.panel} tabIndex={-1}>
          {renderStatus(s)}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
};
