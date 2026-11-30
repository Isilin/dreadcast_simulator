import { useEffect, useRef, useState } from 'react';

import {
  addDiffs,
  describeChanges,
  diffTotals,
  mergeChanges,
  pruneChanges,
  totalsOf,
  type StatChanges,
  type StatTotals,
} from './stat-changes.rules';
import type { StatSheetGroup } from './stat-sheet.rules';

/** How long a change stays highlighted. */
const HOLD_MS = 1800;
/** After a build is opened, its stats are a starting point, not an edit. */
const QUIET_MS = 700;
/** Pause after the last edit before the screen reader hears the summary. */
const ANNOUNCE_DELAY_MS = 900;

export interface StatChangesState {
  changes: StatChanges;
  /** Polite summary of the last edits, for a live region. */
  announcement: string;
}

/**
 * Stats moved by the visitor's own edits. Loading a build (on arrival, or
 * another slot through `buildKey`) only sets the baseline: nothing lights up
 * before the visitor has clicked or typed on the page.
 */
export const useStatChanges = (
  groups: StatSheetGroup[],
  buildKey?: string,
): StatChangesState => {
  const [changes, setChanges] = useState<StatChanges>({});
  const [changesBuildKey, setChangesBuildKey] = useState(buildKey);
  const [announcement, setAnnouncement] = useState('');
  // Another build opened: the highlights of the previous one go away now,
  // not one render later.
  if (changesBuildKey !== buildKey) {
    setChangesBuildKey(buildKey);
    setChanges({});
  }
  const previous = useRef<StatTotals | null>(null);
  const hasInteracted = useRef(false);
  const quietUntil = useRef(0);
  const nextId = useRef(0);
  const burst = useRef<StatTotals>({});
  const announceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  useEffect(() => {
    const markInteraction = () => {
      hasInteracted.current = true;
    };
    window.addEventListener('pointerdown', markInteraction, true);
    window.addEventListener('keydown', markInteraction, true);
    return () => {
      window.removeEventListener('pointerdown', markInteraction, true);
      window.removeEventListener('keydown', markInteraction, true);
      clearTimeout(announceTimer.current);
    };
  }, []);

  useEffect(() => {
    quietUntil.current = performance.now() + QUIET_MS;
    burst.current = {};
  }, [buildKey]);

  useEffect(() => {
    const next = totalsOf(groups);
    const diff = previous.current ? diffTotals(previous.current, next) : {};
    previous.current = next;
    const now = performance.now();
    if (
      !hasInteracted.current ||
      now < quietUntil.current ||
      Object.keys(diff).length === 0
    ) {
      return;
    }

    nextId.current += 1;
    const id = nextId.current;
    setChanges((current) =>
      mergeChanges(current, diff, { id, expiresAt: now + HOLD_MS }),
    );

    burst.current = addDiffs(burst.current, diff);
    const summary = describeChanges(burst.current, groups);
    clearTimeout(announceTimer.current);
    announceTimer.current = setTimeout(() => {
      burst.current = {};
      if (summary) setAnnouncement(summary);
    }, ANNOUNCE_DELAY_MS);
  }, [groups]);

  useEffect(() => {
    const expiries = Object.values(changes).map(({ expiresAt }) => expiresAt);
    if (expiries.length === 0) return undefined;
    const timer = setTimeout(
      () => setChanges((current) => pruneChanges(current, performance.now())),
      Math.max(0, Math.min(...expiries) - performance.now()),
    );
    return () => clearTimeout(timer);
  }, [changes]);

  return { changes, announcement };
};
