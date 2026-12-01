import { Dialog } from '@base-ui/react/dialog';
import { useQuery } from '@tanstack/react-query';
import { useId, useMemo, useState } from 'react';

import {
  buildStatComparison,
  computeSnapshotStats,
  formatSignedStatValue,
  formatStatValue,
  type BuildCatalogs,
} from '../../model';
import styles from './CompareDialog.module.css';

import type { Stat } from '@/domain';
import {
  fetchRemoteBuilds,
  getDefaultBuildName,
  readLastActiveSlot,
} from '@/feature/persistence';
import { Modal, Spinner } from '@/ui';

interface CompareDialogProps {
  title: string;
  publishedStats: Record<Stat, number>;
  catalogs: BuildCatalogs;
}

/**
 * Compares a published build with one of the user's saved builds.
 */
export const CompareDialog = ({
  title,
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

  const rows = useMemo(() => {
    const snapshot = slot ? builds.data?.[slot] : null;
    if (!snapshot) return null;

    // Zero on both sides says nothing: mostly combat bonuses neither has.
    return buildStatComparison(
      publishedStats,
      computeSnapshotStats(snapshot, catalogs),
    ).filter((row) => row.published !== 0 || row.mine !== 0);
  }, [builds.data, catalogs, publishedStats, slot]);

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Trigger className={styles.trigger}>Comparer</Dialog.Trigger>
      {/* A four-column table: the medium dialog, filled. */}
      <Modal size="md">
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

            {rows ? (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th scope="col">Statistique</th>
                      <th scope="col" title={title}>
                        Publié
                      </th>
                      <th scope="col">Mon build</th>
                      <th scope="col" title="Publié moins mon build">
                        Écart
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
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
                <p className={styles.legend}>
                  Écart = publié − mon build : en vert, le build publié a plus ;
                  en rouge, le vôtre. Les statistiques à 0 des deux côtés sont
                  masquées.
                </p>
              </div>
            ) : null}
          </div>
        </Modal.Content>
      </Modal>
    </Dialog.Root>
  );
};
