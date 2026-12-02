import { Dialog } from '@base-ui/react/dialog';
import { useQuery } from '@tanstack/react-query';
import { useId, useMemo, useState } from 'react';

import {
  buildEquipmentComparison,
  buildStatComparison,
  computeSnapshotStats,
  restoreSnapshot,
  formatSignedStatValue,
  formatStatValue,
  type BuildCatalogs,
} from '../../model';
import styles from './CompareDialog.module.css';

import type { Stat } from '@/domain';
import {
  type BuildSnapshot,
  fetchRemoteBuilds,
  getDefaultBuildName,
  readLastActiveSlot,
} from '@/feature/persistence';
import { Modal, Spinner } from '@/ui';

interface CompareDialogProps {
  title: string;
  publishedSnapshot: BuildSnapshot;
  publishedStats: Record<Stat, number>;
  catalogs: BuildCatalogs;
}

/**
 * Compares a published build with one of the user's saved builds.
 */
export const CompareDialog = ({
  title,
  publishedSnapshot,
  publishedStats,
  catalogs,
}: CompareDialogProps) => {
  const selectId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  const builds = useQuery({
    queryKey: ['community', 'compare', 'my-builds'],
    queryFn: async ({ signal }) => {
      // The normalizer (Effect Schema) is loaded with the builds.
      const [remoteBuilds, { toBuildSnapshot }] = await Promise.all([
        fetchRemoteBuilds(signal),
        import('../../services/community.snapshot'),
      ]);
      // Normalized like published builds; null when unreadable.
      return Object.fromEntries(
        Object.entries(remoteBuilds).map(([slot, build]) => [
          slot,
          toBuildSnapshot(build),
        ]),
      );
    },
    enabled: isOpen,
    staleTime: 0,
  });

  const slots = useMemo(
    () =>
      Object.keys(builds.data ?? {}).sort(
        (slotA, slotB) => Number(slotA) - Number(slotB),
      ),
    [builds.data],
  );

  const lastSlot = readLastActiveSlot();
  const slot =
    selectedSlot ??
    (lastSlot && slots.includes(lastSlot) ? lastSlot : (slots[0] ?? null));

  const comparison = useMemo(() => {
    const snapshot = slot ? builds.data?.[slot] : null;
    if (!snapshot) return null;

    return {
      equipment: buildEquipmentComparison(
        restoreSnapshot(publishedSnapshot, catalogs),
        restoreSnapshot(snapshot, catalogs),
      ),
      // Zero on both sides says nothing: mostly combat bonuses neither has.
      stats: buildStatComparison(
        publishedStats,
        computeSnapshotStats(snapshot, catalogs),
      ).filter((row) => row.published !== 0 || row.mine !== 0),
    };
  }, [builds.data, catalogs, publishedSnapshot, publishedStats, slot]);
  const differentSlots =
    comparison?.equipment.filter((row) => !row.same).length ?? 0;

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Trigger className={styles.trigger}>Comparer</Dialog.Trigger>
      {/* Two tables, slot names and stats: the large dialog. */}
      <Modal size="lg">
        <Modal.Header>
          <Modal.Title>Comparer avec mon build</Modal.Title>
        </Modal.Header>
        <Modal.Content>
          <div className={styles.body}>
            {builds.isPending ? <Spinner /> : null}
            {builds.isError ? (
              <p className={styles.error} role="alert">
                Impossible de charger vos builds.
              </p>
            ) : null}
            {builds.data && slots.length === 0 ? (
              <p className={styles.muted}>Aucun build sauvegardé à comparer.</p>
            ) : null}

            {slots.length > 0 ? (
              <label htmlFor={selectId} className={styles.picker}>
                <span className={styles.label}>Mon build</span>
                <select
                  id={selectId}
                  className={styles.select}
                  value={slot ?? ''}
                  onChange={(event) => setSelectedSlot(event.target.value)}
                >
                  {slots.map((entry) => (
                    <option key={entry} value={entry}>
                      {builds.data?.[entry]?.name?.trim() ||
                        getDefaultBuildName(entry)}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            {comparison ? (
              <>
                <section
                  className={styles.section}
                  aria-labelledby={`${selectId}-equipment`}
                >
                  <h3 id={`${selectId}-equipment`} className={styles.heading}>
                    Équipement
                    <span className={styles.count}>
                      {differentSlots === 0
                        ? 'identique'
                        : `${differentSlots} différence${differentSlots > 1 ? 's' : ''}`}
                    </span>
                  </h3>
                  <div className={styles.tableWrapper}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th scope="col">Emplacement</th>
                          <th scope="col" title={title}>
                            Publié
                          </th>
                          <th scope="col">Mon build</th>
                        </tr>
                      </thead>
                      <tbody>
                        {comparison.equipment.map((row) => (
                          <tr
                            key={row.key}
                            className={row.same ? styles.same : styles.changed}
                          >
                            <th scope="row">{row.label}</th>
                            <td>{row.published ?? 'Vide'}</td>
                            <td>
                              {row.mine ?? 'Vide'}
                              {row.same ? (
                                <span className="visuallyHidden">
                                  {' '}
                                  (identique)
                                </span>
                              ) : null}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section
                  className={styles.section}
                  aria-labelledby={`${selectId}-stats`}
                >
                  <h3 id={`${selectId}-stats`} className={styles.heading}>
                    Statistiques
                  </h3>
                  <div className={styles.tableWrapper}>
                    <table className={`${styles.table} ${styles.numeric}`}>
                      <thead>
                        <tr>
                          <th scope="col">Statistique</th>
                          <th scope="col" title={title}>
                            Publié
                          </th>
                          <th scope="col">Mon build</th>
                          <th scope="col">Si vous passiez</th>
                        </tr>
                      </thead>
                      <tbody>
                        {comparison.stats.map((row) => (
                          <tr key={row.stat}>
                            {/* Full names: the dialog has the room, the codes
                                meant nothing to a newcomer. */}
                            <th scope="row">{row.label}</th>
                            <td>{formatStatValue(row.published)}</td>
                            <td>{formatStatValue(row.mine)}</td>
                            <td
                              className={
                                row.delta > 0
                                  ? styles.higher
                                  : row.delta < 0
                                    ? styles.lower
                                    : styles.equal
                              }
                            >
                              {formatSignedStatValue(row.delta)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {/* Read from the user's side, like every delta of the
                      workbench: + is what they would gain. */}
                  <p className={styles.legend}>
                    « Si vous passiez » : ce que votre build gagnerait (+) ou
                    perdrait (−) en prenant celui-ci. Les statistiques à 0 des
                    deux côtés sont masquées.
                  </p>
                </section>
              </>
            ) : null}
          </div>
        </Modal.Content>
      </Modal>
    </Dialog.Root>
  );
};
