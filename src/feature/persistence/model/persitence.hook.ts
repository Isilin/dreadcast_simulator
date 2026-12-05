import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import type { SaveQueueState } from '../services/build-save-queue';
import {
  deleteRemoteBuild,
  fetchRemoteBuilds,
  getRemoteSaveState,
  subscribeRemoteSaves,
} from '../services/persistence.remote';
import {
  AUTHENTICATED_FREE_SLOTS,
  GUEST_SLOTS,
  getDefaultBuildName,
  readBuilds,
  readLastActiveSlot,
  resolveBuildPersistencePolicy,
  writeBuilds,
  writeLastActiveSlot,
} from '../services/persistence.service';
import type {
  BuildSnapshot,
  BuildStorageMode,
} from '../services/persistence.service';
import { useBuildAutosave } from './autosave.hook';
import { useBuildHistory, type BuildHistory } from './build-history.hook';
import {
  type GuestMergeOutcome,
  loadBuilds as loadAvailableBuilds,
} from './persistence.loader';
import {
  getBuildNameForSlot,
  getBuildSlots,
  getSelectableSlots,
  resolveInitialSlot,
} from './persistence.selectors';
import {
  createBuildSnapshot,
  readBuildStoreState,
  resetBuildStores,
  restoreBuildToStores,
} from './persistence.snapshot';

import { useAuthState } from '@/feature/auth';
import type { Item } from '@/feature/item';
import type { Kit } from '@/feature/kit';
import { useActiveSubscription } from '@/feature/subscription';

interface HookParams {
  allItems: Item[] | undefined;
  allKits: Kit[] | undefined;
  /** Slot to open first (e.g. a build just copied from the Communauté). */
  initialSlot?: number;
}

export interface BuildPersistenceState {
  active: string;
  setActive: (slot: string) => void;
  builds: Record<string, BuildSnapshot>;
  slots: string[];
  /** Existing builds and the next free slot: the others are greyed out. */
  selectableSlots: string[];
  maxVisibleSlots: number;
  hasUnlimitedSlots: boolean;
  storageMode: BuildStorageMode;
  /** The builds could not be loaded: nothing is saved until a retry works. */
  loadError: boolean;
  retryLoad: () => void;
  /** Saves of the account (always idle for a guest). */
  saveState: SaveQueueState;
  retrySaves: () => void;
  getBuildName: (slot: string) => string;
  setActiveBuildName: (name: string) => void;
  /**
   * Saves the active build immediately (bypassing the autosave debounce) and
   * resolves once it is persisted. Used before publishing to the Communauté.
   */
  saveActiveBuildNow: () => Promise<BuildSnapshot>;
  /**
   * Deletes the build of the active slot: the next builds move up one slot.
   * Guests get an empty build back.
   */
  deleteActiveBuild: () => Promise<void>;
  /**
   * Copies the active build into the next free slot and opens it; null when
   * there is no room (or for a guest, who keeps one build).
   */
  duplicateActiveBuild: (() => void) | null;
  /** What became of the guest build at sign-in, until dismissed. */
  guestMerge: GuestMergeOutcome | null;
  dismissGuestMerge: () => void;
  /** Undo and redo of the edits of the open build. */
  history: BuildHistory;
}

interface LoadOutcome {
  /** Load that produced the current builds. */
  key: string;
  failed: boolean;
}

const NO_SAVES: SaveQueueState = { status: 'idle', failedSlots: new Set() };

/** Latest build of a slot: an empty slot gets the stores' build. */
const currentBuildOf = (
  builds: Record<string, BuildSnapshot>,
  slot: string,
): BuildSnapshot =>
  builds[slot] ?? createBuildSnapshot(slot, readBuildStoreState());

export function useBuildPersistence({
  allItems,
  allKits,
  initialSlot,
}: HookParams): BuildPersistenceState {
  const { session } = useAuthState();
  const isAuthenticated = Boolean(session?.user);
  const [active, setActive] = useState<string>(() =>
    resolveInitialSlot(initialSlot, readLastActiveSlot()),
  );
  const [builds, setBuilds] = useState<Record<string, BuildSnapshot>>({});
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loadOutcome, setLoadOutcome] = useState<LoadOutcome | null>(null);
  // Bumped when the builds are replaced under the active slot (deletion).
  const [restoreVersion, setRestoreVersion] = useState(0);
  const [guestMerge, setGuestMerge] = useState<GuestMergeOutcome | null>(null);
  const dismissGuestMerge = useCallback(() => setGuestMerge(null), []);

  const {
    isSubscriber: hasValidSubscription,
    isLoading: isSubscriptionLoading,
  } = useActiveSubscription();

  const persistencePolicy = useMemo(
    () =>
      resolveBuildPersistencePolicy({
        isAuthenticated,
        hasValidSubscription,
      }),
    [hasValidSubscription, isAuthenticated],
  );

  // Signing in or out, or retrying, starts a new load: until it ends nothing
  // is restored nor saved.
  const loadKey = `${persistencePolicy.mode}:${session?.user?.dreadcastId ?? ''}:${loadAttempt}`;
  const isLoadingBuilds = loadOutcome?.key !== loadKey;
  const loadError = !isLoadingBuilds && loadOutcome?.failed === true;

  const remoteSaveState = useSyncExternalStore(
    subscribeRemoteSaves,
    getRemoteSaveState,
  );

  const isRestoringRef = useRef(false);
  const activeRef = useRef(active);
  const buildsRef = useRef(builds);
  const policyRef = useRef(persistencePolicy);
  const canSaveRef = useRef(false);
  const prevModeRef = useRef<BuildStorageMode | null>(null);
  const loadedKeyRef = useRef<string | null>(null);

  activeRef.current = active;
  buildsRef.current = builds;
  policyRef.current = persistencePolicy;
  canSaveRef.current = !isLoadingBuilds && !loadError;

  useEffect(() => {
    // Loaded already: reloading would replace edits not saved yet.
    if (loadedKeyRef.current === loadKey) {
      return;
    }
    // The guest build joins the account only if its plan leaves room.
    if (persistencePolicy.mode === 'remote' && isSubscriptionLoading) {
      return;
    }

    let cancelled = false;
    const currentMode = persistencePolicy.mode;
    const prevMode = prevModeRef.current;
    prevModeRef.current = currentMode;

    const loadBuilds = async () => {
      try {
        const loadedBuilds = await loadAvailableBuilds({
          mode: currentMode,
          previousMode: prevMode,
          inMemorySlot1:
            prevMode === 'remote' ? buildsRef.current['1'] : undefined,
          buildLimit: policyRef.current.hasUnlimitedSlots
            ? null
            : AUTHENTICATED_FREE_SLOTS,
          onGuestMerge: (outcome) => {
            if (cancelled) return;
            setGuestMerge(outcome);
            // The build just carried over is the one being worked on.
            if (outcome.kind === 'added') setActive(outcome.slot);
          },
        });

        if (!cancelled) {
          loadedKeyRef.current = loadKey;
          setBuilds(loadedBuilds);
          setLoadOutcome({ key: loadKey, failed: false });
        }
      } catch {
        // Shown with a retry: saving now would overwrite the real builds.
        if (!cancelled) {
          loadedKeyRef.current = loadKey;
          setBuilds({});
          setLoadOutcome({ key: loadKey, failed: true });
        }
      }
    };

    void loadBuilds();

    return () => {
      cancelled = true;
    };
  }, [isSubscriptionLoading, loadKey, persistencePolicy.mode]);

  const slots = useMemo(() => {
    return getBuildSlots({
      mode: persistencePolicy.mode,
      hasUnlimitedSlots: persistencePolicy.hasUnlimitedSlots,
      builds,
    });
  }, [builds, persistencePolicy.hasUnlimitedSlots, persistencePolicy.mode]);

  const selectableSlots = useMemo(
    () => getSelectableSlots(slots, builds),
    [builds, slots],
  );

  useEffect(() => {
    // Wait for auth, subscription and builds: until then the slot list is the
    // free-plan one and would wrongly reset a remembered or copied slot.
    if (isLoadingBuilds || isSubscriptionLoading || loadError) {
      return;
    }

    if (selectableSlots.includes(active)) {
      writeLastActiveSlot(active);
      return;
    }

    // Remembered slot gone (builds deleted elsewhere): open the last build.
    const lastBuildSlot = [...selectableSlots]
      .reverse()
      .find((slot) => buildsRef.current[slot]);
    setActive(lastBuildSlot ?? selectableSlots[0] ?? String(GUEST_SLOTS));
  }, [
    active,
    isLoadingBuilds,
    isSubscriptionLoading,
    loadError,
    selectableSlots,
  ]);

  useEffect(() => {
    if (!allItems || !allKits || isLoadingBuilds) {
      return;
    }

    // Only when the slot, the load or the catalog changes: a save answer
    // must never write the stores back.
    isRestoringRef.current = true;
    const build = buildsRef.current[active];

    if (build) {
      restoreBuildToStores(build, allItems, allKits);
    } else {
      resetBuildStores();
    }

    setTimeout(() => {
      isRestoringRef.current = false;
    }, 0);
  }, [active, allItems, allKits, isLoadingBuilds, restoreVersion]);

  const history = useBuildHistory(isRestoringRef);

  const { saveNow, flushPendingSaves, cancelPendingSave, retryFailedSaves } =
    useBuildAutosave({
      activeRef,
      buildsRef,
      canSaveRef,
      isRestoringRef,
      policyRef,
      setBuilds,
    });

  // The next slot, when the account has room and the build exists.
  const duplicateSlot = String(Object.keys(builds).length + 1);
  const canDuplicate =
    persistencePolicy.mode === 'remote' &&
    !isLoadingBuilds &&
    !loadError &&
    Boolean(builds[active]) &&
    slots.includes(duplicateSlot) &&
    !builds[duplicateSlot];

  const duplicateActiveBuild = () => {
    if (!canSaveRef.current) return;
    const source = activeRef.current;
    const copy = {
      ...currentBuildOf(buildsRef.current, source),
      name: `${getBuildNameForSlot(buildsRef.current, source)} (copie)`,
    };
    // The copy is in the builds at once (the save goes on behind): the new
    // slot opens on it. Failures show through the save state.
    void saveNow(duplicateSlot, copy).catch(() => undefined);
    setActive(duplicateSlot);
  };

  const getBuildName = (slot: string): string => {
    return getBuildNameForSlot(builds, slot);
  };

  const setActiveBuildName = (name: string) => {
    if (!canSaveRef.current) {
      return;
    }

    const slot = activeRef.current;
    const normalizedName = name.trim();
    const nextName =
      normalizedName.length > 0 ? normalizedName : getDefaultBuildName(slot);
    if (nextName === getBuildNameForSlot(buildsRef.current, slot)) {
      return;
    }

    // Failures show through the save state.
    void saveNow(slot, {
      ...currentBuildOf(buildsRef.current, slot),
      name: nextName,
    }).catch(() => undefined);
  };

  const saveActiveBuildNow = useCallback(async (): Promise<BuildSnapshot> => {
    const slot = activeRef.current;
    return saveNow(slot, currentBuildOf(buildsRef.current, slot));
  }, [saveNow]);

  const deleteActiveBuild = useCallback(async (): Promise<void> => {
    const slot = activeRef.current;

    // An autosave of the build being deleted would recreate it.
    cancelPendingSave(slot);
    isRestoringRef.current = true;

    try {
      if (policyRef.current.mode === 'local') {
        const remainingBuilds = { ...readBuilds() };
        delete remainingBuilds[String(GUEST_SLOTS)];
        writeBuilds(remainingBuilds);
        buildsRef.current = {};
        setBuilds({});
        setRestoreVersion((version) => version + 1);
        return;
      }

      // The edits of the other slots land before the next slots move up.
      flushPendingSaves();
      await deleteRemoteBuild(slot);
      const remainingBuilds = await fetchRemoteBuilds();
      buildsRef.current = remainingBuilds;
      setBuilds(remainingBuilds);
      setRestoreVersion((version) => version + 1);

      // The last build is gone: show the one before instead of an empty slot.
      const slotNumber = Number.parseInt(slot, 10);
      if (!remainingBuilds[slot] && slotNumber > 1) {
        setActive(String(slotNumber - 1));
      }
    } finally {
      isRestoringRef.current = false;
    }
  }, [cancelPendingSave, flushPendingSaves]);

  return {
    active,
    setActive,
    builds,
    slots,
    selectableSlots,
    maxVisibleSlots: persistencePolicy.visibleSlotCount,
    hasUnlimitedSlots: persistencePolicy.hasUnlimitedSlots,
    storageMode: persistencePolicy.mode,
    loadError,
    retryLoad: () => setLoadAttempt((attempt) => attempt + 1),
    saveState: persistencePolicy.mode === 'remote' ? remoteSaveState : NO_SAVES,
    retrySaves: retryFailedSaves,
    getBuildName,
    setActiveBuildName,
    saveActiveBuildNow,
    deleteActiveBuild,
    duplicateActiveBuild: canDuplicate ? duplicateActiveBuild : null,
    guestMerge,
    dismissGuestMerge,
    history,
  };
}
