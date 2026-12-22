import { useCallback, useMemo, useState } from 'react';

import {
  countChangedStats,
  diffTotals,
  summarizeImpact,
  totalsOf,
  type StatImpactEntry,
  type StatTotals,
} from './stat-changes.rules';
import { useStatSheet } from './stat-sheet.selectors';

export interface EditImpact {
  /** What the edit was about, e.g. a slot ("head") or "drug". */
  target: string;
  /** "Tête : Bandana Jaune". */
  label: string;
  /** The biggest stat moves since the edit, largest first. */
  entries: StatImpactEntry[];
  /** How many stats moved in all. */
  changedCount: number;
}

/**
 * What the last edit changed, kept on screen until the next one: on a phone
 * the stats are a long scroll away from the catalogue the edit was made in.
 * `record` is called before the edit, with the stats as they stand.
 */
export const useEditImpact = () => {
  const groups = useStatSheet();
  const [recorded, setRecorded] = useState<{
    target: string;
    label: string;
    before: StatTotals;
  } | null>(null);

  const record = useCallback(
    (target: string, label: string) =>
      setRecorded({ target, label, before: totalsOf(groups) }),
    [groups],
  );
  const clear = useCallback(() => setRecorded(null), []);

  const impact = useMemo<EditImpact | null>(() => {
    if (!recorded) return null;
    const diff = diffTotals(recorded.before, totalsOf(groups));
    return {
      target: recorded.target,
      label: recorded.label,
      entries: summarizeImpact(diff, groups),
      changedCount: countChangedStats(diff),
    };
  }, [groups, recorded]);

  return { impact, record, clear };
};
