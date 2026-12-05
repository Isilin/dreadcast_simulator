import { useCallback, useEffect, useRef, useState } from 'react';

import {
  createHistory,
  recordEdit,
  redoEdit,
  undoEdit,
  type History,
} from './build-history';
import {
  isSameStoreState,
  readBuildStoreState,
  writeBuildStoreState,
  type BuildStoreState,
} from './persistence.snapshot';

import { useDrugStore } from '@/feature/drug/model/drug.store';
import { useImplantStore } from '@/feature/implant/model/implant.store';
import { useItemStore } from '@/feature/item/model/item.store';
import { useKitStore } from '@/feature/kit/model/kit.store';
import { useProfileStore } from '@/feature/profile/model/profile.store';
import { useTitleStore } from '@/feature/title/model/title.store';

export interface BuildHistory {
  /** Edits that can be undone, and undone edits that can be redone. */
  undoCount: number;
  redoCount: number;
  /** False when there was nothing to undo. */
  undo: () => boolean;
  /** False when there was nothing to redo. */
  redo: () => boolean;
}

interface CurrentRef<T> {
  current: T;
}

/**
 * Undo and redo for every edit of the open build (items, kits, implants,
 * profile, drug, titles). One edit may touch several stores at once (an
 * item and its kits): their changes are recorded as one step. Opening,
 * loading or deleting a build starts a new history.
 */
export const useBuildHistory = (
  isRestoringRef: CurrentRef<boolean>,
): BuildHistory => {
  const historyRef = useRef<History<BuildStoreState>>(
    createHistory(readBuildStoreState()),
  );
  const isApplyingRef = useRef(false);
  const isPendingRef = useRef(false);
  const [counts, setCounts] = useState({ undoCount: 0, redoCount: 0 });

  const publish = useCallback(() => {
    const { past, future } = historyRef.current;
    setCounts((current) =>
      current.undoCount === past.length && current.redoCount === future.length
        ? current
        : { undoCount: past.length, redoCount: future.length },
    );
  }, []);

  useEffect(() => {
    const onStoreChange = () => {
      if (isApplyingRef.current) return;
      if (isRestoringRef.current) {
        // Another build, or the same one loaded again: nothing to undo yet.
        historyRef.current = createHistory(readBuildStoreState());
        publish();
        return;
      }
      if (isPendingRef.current) return;
      isPendingRef.current = true;
      // The other stores of the same edit change in the same task.
      queueMicrotask(() => {
        isPendingRef.current = false;
        const next = readBuildStoreState();
        if (isSameStoreState(historyRef.current.present, next)) return;
        historyRef.current = recordEdit(historyRef.current, next);
        publish();
      });
    };
    const unsubscribers = [
      useProfileStore.subscribe(onStoreChange),
      useImplantStore.subscribe(onStoreChange),
      useItemStore.subscribe(onStoreChange),
      useKitStore.subscribe(onStoreChange),
      useDrugStore.subscribe(onStoreChange),
      useTitleStore.subscribe(onStoreChange),
    ];
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [isRestoringRef, publish]);

  const move = useCallback(
    (step: typeof undoEdit) => {
      const moved = step(historyRef.current);
      if (moved === historyRef.current) return false;
      historyRef.current = moved;
      isApplyingRef.current = true;
      try {
        writeBuildStoreState(moved.present);
      } finally {
        isApplyingRef.current = false;
      }
      publish();
      return true;
    },
    [publish],
  );

  const undo = useCallback(() => move(undoEdit), [move]);
  const redo = useCallback(() => move(redoEdit), [move]);

  return { ...counts, undo, redo };
};
