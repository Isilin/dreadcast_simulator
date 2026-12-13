import { useMemo } from 'react';

import {
  formatStatValue,
  restoreSnapshot,
  SPOT_LABELS,
  type BuildCatalogs,
} from '../../model';
import styles from './BuildSheet.module.css';

import { ItemSpotValue, StatValues, type Stat } from '@/domain';
import type { BuildSnapshot } from '@/feature/persistence';
import { GENDER_LABELS, formatRace } from '@/feature/profile';
import { STAT_GROUPS, getStatSheetLabel } from '@/feature/stats';
import { useTitleNames } from '@/feature/title';
import { UiImage } from '@/ui';

interface BuildSheetProps {
  snapshot: BuildSnapshot;
  catalogs: BuildCatalogs;
  stats: Record<Stat, number>;
}

/**
 * Read-only sheet of a build, driven by props (never by the workbench
 * stores, which keep the user's own build).
 */
export const BuildSheet = ({ snapshot, catalogs, stats }: BuildSheetProps) => {
  const restored = useMemo(
    () => restoreSnapshot(snapshot, catalogs),
    [catalogs, snapshot],
  );

  const installedImplants = useMemo(
    () =>
      Object.entries(snapshot.implants)
        .filter(([, level]) => level > 0)
        .sort(([nameA, levelA], [nameB, levelB]) =>
          levelB === levelA ? nameA.localeCompare(nameB) : levelB - levelA,
        ),
    [snapshot.implants],
  );

  // Title names come from their own catalogue: a build still shows when it
  // is unavailable, with the title ids.
  const titleNames = useTitleNames();
  const titles = useMemo(
    () =>
      (snapshot.titles ?? [])
        .map((id) => titleNames[id] ?? id)
        .sort((a, b) => a.localeCompare(b)),
    [snapshot.titles, titleNames],
  );

  const isTwoHanded =
    restored.items.leftArm !== null &&
    restored.items.leftArm.id === restored.items.rightArm?.id &&
    (restored.items.leftArm.hands ?? 1) > 1;

  return (
    <div className={styles.sheet}>
      {/* Who the character is, in one row: four short facts did not each
          need a panel stretched to the height of the equipment list. */}
      <section className={styles.summary} aria-labelledby="sheet-profile">
        <h2 id="sheet-profile" className="visuallyHidden">
          Profil
        </h2>
        <dl className={styles.facts}>
          <div>
            <dt>Profil</dt>
            <dd className={styles.profile}>
              {formatRace(snapshot.profile.race)} ·{' '}
              {GENDER_LABELS[snapshot.profile.gender]}
            </dd>
          </div>
          <div>
            <dt>Drogue</dt>
            <dd>
              {restored.drug?.name ?? 'Aucune'}
              {restored.drug && snapshot.drugBoost
                ? ` (boostée +${snapshot.drugBoost})`
                : null}
            </dd>
          </div>
          <div className={styles.factWide}>
            <dt>Implants</dt>
            <dd>
              {installedImplants.length > 0 ? (
                <ul className={styles.chips}>
                  {installedImplants.map(([name, level]) => (
                    <li key={name}>
                      {name} <strong>{level}</strong>
                    </li>
                  ))}
                </ul>
              ) : (
                <span className={styles.empty}>Aucun</span>
              )}
            </dd>
          </div>
          <div className={styles.factWide}>
            <dt>Titres</dt>
            <dd>
              {titles.length > 0 ? (
                <ul className={styles.chips}>
                  {titles.map((name) => (
                    <li key={name}>{name}</li>
                  ))}
                </ul>
              ) : (
                <span className={styles.empty}>Aucun</span>
              )}
            </dd>
          </div>
        </dl>
      </section>

      {/* The outcome before the recipe: the stats lead, beside the gear. */}
      <section className={styles.block} aria-labelledby="sheet-stats">
        <h2 id="sheet-stats" className={styles.heading}>
          Statistiques
        </h2>
        {STAT_GROUPS.map((group) => {
          // Combat bonuses are rare: only the ones the build has.
          const groupStats =
            group.id === 'combat'
              ? group.stats.filter((stat) => (stats[stat] ?? 0) !== 0)
              : group.stats;
          return (
            <div key={group.id} className={styles.statGroup}>
              <h3 className={styles.statGroupName}>{group.label}</h3>
              {groupStats.length > 0 ? (
                <dl className={styles.stats}>
                  {groupStats.map((stat) => (
                    <div
                      key={stat}
                      className={styles.stat}
                      data-empty={(stats[stat] ?? 0) === 0 || undefined}
                    >
                      <dt title={StatValues[stat].label}>
                        {getStatSheetLabel(stat)}
                      </dt>
                      <dd>{formatStatValue(stats[stat] ?? 0)}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className={styles.empty}>Aucun bonus</p>
              )}
            </div>
          );
        })}
      </section>

      <section className={styles.block} aria-labelledby="sheet-equipment">
        <h2 id="sheet-equipment" className={styles.heading}>
          Équipement et kits
        </h2>
        <ul className={styles.slots}>
          {ItemSpotValue.map((spot) => {
            const item = restored.items[spot];
            const kits = restored.kits[spot];
            const isSecondHand = spot === 'rightArm' && isTwoHanded;

            return (
              <li key={spot} className={styles.slot}>
                <span className={styles.slotLabel}>{SPOT_LABELS[spot]}</span>
                {item ? (
                  <div className={styles.item}>
                    <UiImage
                      src={item.image}
                      alt=""
                      decorative
                      size={44}
                      fit="contain"
                      radius={4}
                    />
                    <div>
                      <p className={styles.itemName}>{item.name}</p>
                      <p className={styles.itemMeta}>
                        {isSecondHand ? 'Arme à deux mains' : null}
                        {!isSecondHand && item.damageBonus
                          ? `Bonus de dégâts +${item.damageBonus}`
                          : null}
                        {!isSecondHand && item.minHeal !== undefined
                          ? ` Soin ${item.minHeal}–${item.maxHeal ?? item.minHeal}`
                          : null}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className={styles.empty}>Vide</p>
                )}
                {kits.length > 0 ? (
                  <ul className={styles.kits}>
                    {kits.map((selection, index) => (
                      <li key={`${selection.kit.id}-${index}`}>
                        Kit {selection.kit.name}
                        {selection.number > 1 ? ` ×${selection.number}` : ''}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
};
