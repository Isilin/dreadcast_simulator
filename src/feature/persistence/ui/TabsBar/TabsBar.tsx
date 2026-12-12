import { Tabs } from '@base-ui/react/tabs';
import { Link } from '@tanstack/react-router';

import type { BuildPersistenceState } from '../../model/persitence.hook';
import styles from './TabsBar.module.css';

import { PlusIcon, Popover, PopoverClose, popoverClasses } from '@/ui';
import Routes from '@/utils/routes';

interface TabsBarProps {
  persistence: BuildPersistenceState;
}

const savedTimeFormatter = new Intl.DateTimeFormat('fr-FR', {
  timeStyle: 'short',
});
const savedDayFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: '2-digit',
});

const isToday = (date: Date) =>
  date.toDateString() === new Date().toDateString();

/** "à 16:09" today, "le 04/12 à 16:09" before: the year said nothing. */
const formatSavedAt = (date: Date) =>
  isToday(date)
    ? `à ${savedTimeFormatter.format(date)}`
    : `le ${savedDayFormatter.format(date)} à ${savedTimeFormatter.format(date)}`;

/** The hour for a save made today, the day otherwise: fits a phone row. */
const formatShortSavedAt = (date: Date) =>
  isToday(date)
    ? savedTimeFormatter.format(date)
    : savedDayFormatter.format(date);

export const TabsBar = ({ persistence }: TabsBarProps) => {
  const {
    active,
    setActive,
    builds,
    slots,
    selectableSlots,
    maxVisibleSlots,
    hasUnlimitedSlots,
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
          <span className={styles.long}>Enregistré {formatSavedAt(date)}</span>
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
  const canOpenSlot = storageMode === 'remote' && openSlot !== undefined;

  // The builds that exist, and the open one even while still empty: no
  // greyed-out placeholders, the + is the one way to start a build.
  const visibleSlots = slots.filter((s) => builds[s] || s === active);
  const buildCount = slots.filter((s) => builds[s]).length;
  // A guest keeps one build: the + popover says so better than "0/1".
  const limit =
    hasUnlimitedSlots || storageMode === 'local' ? null : maxVisibleSlots;

  const handleAddSlot = () => {
    // Opening the empty slot is what creates the build: the first edit
    // saves it. Subscribers always have one; members, until their 5th.
    if (openSlot) setActive(openSlot);
  };

  const addButton = (
    <button
      type="button"
      className={styles.addTab}
      onClick={canOpenSlot ? handleAddSlot : undefined}
      aria-label="Nouveau build"
      title={canOpenSlot ? 'Nouveau build' : undefined}
    >
      <PlusIcon className={styles.addIcon} />
    </button>
  );

  return (
    <Tabs.Root value={active} onValueChange={setActive} className={styles.root}>
      <Tabs.List className={styles.tabList}>
        {visibleSlots.map((s) => (
          <Tabs.Tab
            key={s}
            value={s}
            title={getBuildName(s)}
            className={
              active === s
                ? `${styles.tab} ${styles.active}`
                : `${styles.tab} ${styles.inactive}`
            }
          >
            {/* The name, not a bare number: variants are told apart by
                what they are ("Archer furtif"), not by their slot. */}
            <span className={styles.tabName}>{getBuildName(s)}</span>
          </Tabs.Tab>
        ))}
        {canOpenSlot ? (
          addButton
        ) : (
          // What the + gives depends on the account: say it before leaving
          // the workbench for the sign-in or the plans.
          <Popover
            trigger={addButton}
            placement="top"
            title={
              storageMode === 'local'
                ? 'Garder plusieurs builds'
                : `${limit} builds au maximum`
            }
          >
            {storageMode === 'local' ? (
              <p>
                Sans compte, ce navigateur garde un seul build : en commencer un
                autre remplacerait celui-ci. Connectez-vous avec votre
                identifiant matriciel, comme sur les autres outils Dreadcast,
                pour en garder jusqu’à 5, synchronisés entre vos appareils ;
                celui-ci rejoindra votre compte.
              </p>
            ) : (
              <p>
                Votre compte garde {limit} builds. Les abonnés en gardent autant
                qu’ils veulent.
              </p>
            )}
            <div className={popoverClasses.actions}>
              {/* Nothing to cancel here: the popover only informs. */}
              <PopoverClose>Fermer</PopoverClose>
              {storageMode === 'local' ? (
                <Link
                  to={Routes.connection}
                  search={{ redirect: Routes.home }}
                  className={popoverClasses.primary}
                >
                  Se connecter
                </Link>
              ) : (
                <Link
                  to={Routes.subscription}
                  className={popoverClasses.primary}
                >
                  Voir l’abonnement
                </Link>
              )}
            </div>
          </Popover>
        )}
      </Tabs.List>
      {limit !== null ? (
        <span
          className={styles.count}
          title={`${buildCount} build${buildCount > 1 ? 's' : ''} sur ${limit}`}
        >
          {buildCount}/{limit}
          <span className="visuallyHidden"> builds</span>
        </span>
      ) : null}
      {visibleSlots.map((s) => (
        // A status line, not content to reach: out of the Tab order.
        <Tabs.Panel key={s} value={s} className={styles.panel} tabIndex={-1}>
          {renderStatus(s)}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
};
