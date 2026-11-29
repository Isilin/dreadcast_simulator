import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useRef,
} from 'react';

import {
  getRemoteSaveState,
  saveRemoteBuild,
} from '../services/persistence.remote';
import {
  GUEST_SLOTS,
  type BuildPersistencePolicy,
  type BuildSnapshot,
  type BuildStorageMode,
  readBuilds,
  writeBuilds,
} from '../services/persistence.service';
import { areBuildsEqual, isSameBuild } from './persistence.selectors';
import {
  createBuildSnapshot,
  readBuildStoreState,
} from './persistence.snapshot';

import { useDrugStore } from '@/feature/drug/model/drug.store';
import { useImplantStore } from '@/feature/implant/model/implant.store';
import { useItemStore } from '@/feature/item/model/item.store';
import { useKitStore } from '@/feature/kit/model/kit.store';
import { useProfileStore } from '@/feature/profile/model/profile.store';
import { useTitleStore } from '@/feature/title/model/title.store';

interface CurrentRef<T> {
  current: T;
}

interface UseAutosaveParams {
  activeRef: CurrentRef<string>;
  buildsRef: CurrentRef<Record<string, BuildSnapshot>>;
  /** False while the builds load, or when they failed to load. */
  canSaveRef: CurrentRef<boolean>;
  isRestoringRef: CurrentRef<boolean>;
  policyRef: CurrentRef<BuildPersistencePolicy>;
  setBuilds: Dispatch<SetStateAction<Record<string, BuildSnapshot>>>;
}

export interface BuildAutosave {
  /** Records a new state of a slot's build and saves it right away. */
  saveNow: (slot: string, build: BuildSnapshot) => Promise<BuildSnapshot>;
  /** Sends the debounced saves now. */
  flushPendingSaves: () => void;
  /** Drops the debounced save of a slot (e.g. its build is being deleted). */
  cancelPendingSave: (slot: string) => void;
  /** Saves again the latest build of the slots whose save failed. */
  retryFailedSaves: () => void;
}

interface PendingSave {
  timer: number;
  /** Storage of the edit: dropped if the user signed in or out meanwhile. */
  mode: BuildStorageMode;
}

const AUTOSAVE_DELAY_MS = 250;

/**
 * Saves the active build after each change of the stores. `builds` holds
 * the latest state of every slot as soon as it changes (the stores are the
 * truth), and a save answer only records its date: it never writes the
 * stores back, so an edit made while a save is in flight is kept.
 */
export const useBuildAutosave = ({
  activeRef,
  buildsRef,
  canSaveRef,
  isRestoringRef,
  policyRef,
  setBuilds,
}: UseAutosaveParams): BuildAutosave => {
  const pendingRef = useRef(new Map<string, PendingSave>());

  const updateBuild = useCallback(
    (slot: string, build: BuildSnapshot) => {
      buildsRef.current = { ...buildsRef.current, [slot]: build };
      setBuilds((previousBuilds) => ({ ...previousBuilds, [slot]: build }));
    },
    [buildsRef, setBuilds],
  );

  /** Dates the build of a slot, unless it changed again since it was sent. */
  const markSaved = useCallback(
    (slot: string, sentBuild: BuildSnapshot, savedAt: number | undefined) => {
      const currentBuild = buildsRef.current[slot];
      if (currentBuild && isSameBuild(currentBuild, sentBuild)) {
        updateBuild(slot, { ...currentBuild, savedAt });
      }
    },
    [buildsRef, updateBuild],
  );

  const persist = useCallback(
    async (slot: string, mode: BuildStorageMode): Promise<BuildSnapshot> => {
      const build = buildsRef.current[slot];
      if (!build || mode !== policyRef.current.mode) {
        throw new Error('Sauvegarde abandonnée : connexion changée.');
      }

      if (mode === 'local') {
        const savedBuild = { ...build, savedAt: Date.now() };
        writeBuilds({ ...readBuilds(), [String(GUEST_SLOTS)]: savedBuild });
        markSaved(slot, build, savedBuild.savedAt);
        return savedBuild;
      }

      // Failures show through the save queue state.
      const { snapshot, saved } = await saveRemoteBuild(slot, build);
      markSaved(slot, snapshot, saved.savedAt);
      return saved;
    },
    [buildsRef, markSaved, policyRef],
  );

  const cancelPendingSave = useCallback((slot: string) => {
    const pending = pendingRef.current.get(slot);
    if (pending) {
      window.clearTimeout(pending.timer);
      pendingRef.current.delete(slot);
    }
  }, []);

  const flushPendingSaves = useCallback(() => {
    [...pendingRef.current].forEach(([slot, { mode }]) => {
      cancelPendingSave(slot);
      void persist(slot, mode).catch(() => undefined);
    });
  }, [cancelPendingSave, persist]);

  const saveNow = useCallback(
    (slot: string, build: BuildSnapshot) => {
      cancelPendingSave(slot);
      updateBuild(slot, build);
      return persist(slot, policyRef.current.mode);
    },
    [cancelPendingSave, persist, policyRef, updateBuild],
  );

  const retryFailedSaves = useCallback(() => {
    getRemoteSaveState().failedSlots.forEach((slot) => {
      void persist(slot, 'remote').catch(() => undefined);
    });
  }, [persist]);

  useEffect(() => {
    const scheduleSave = () => {
      if (isRestoringRef.current || !canSaveRef.current) {
        return;
      }

      const slot = activeRef.current;
      const previousBuild = buildsRef.current[slot];
      const candidateBuild = createBuildSnapshot(
        slot,
        readBuildStoreState(),
        previousBuild,
      );
      if (areBuildsEqual(previousBuild, candidateBuild)) {
        return;
      }

      updateBuild(slot, candidateBuild);
      cancelPendingSave(slot);
      const mode = policyRef.current.mode;
      const timer = window.setTimeout(() => {
        pendingRef.current.delete(slot);
        void persist(slot, mode).catch(() => undefined);
      }, AUTOSAVE_DELAY_MS);
      pendingRef.current.set(slot, { timer, mode });
    };

    const flushWhenHidden = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingSaves();
      }
    };

    const unsubscribers = [
      useProfileStore.subscribe(scheduleSave),
      useImplantStore.subscribe(scheduleSave),
      useItemStore.subscribe(scheduleSave),
      useKitStore.subscribe(scheduleSave),
      useDrugStore.subscribe(scheduleSave),
      useTitleStore.subscribe(scheduleSave),
    ];
    // Closing the tab must not drop an edit made during the debounce window.
    document.addEventListener('visibilitychange', flushWhenHidden);
    window.addEventListener('pagehide', flushPendingSaves);

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      document.removeEventListener('visibilitychange', flushWhenHidden);
      window.removeEventListener('pagehide', flushPendingSaves);
      // Leaving the workbench (e.g. to the Communauté) must not drop it either.
      flushPendingSaves();
    };
  }, [
    activeRef,
    buildsRef,
    canSaveRef,
    cancelPendingSave,
    flushPendingSaves,
    isRestoringRef,
    persist,
    policyRef,
    updateBuild,
  ]);

  return { saveNow, flushPendingSaves, cancelPendingSave, retryFailedSaves };
};
