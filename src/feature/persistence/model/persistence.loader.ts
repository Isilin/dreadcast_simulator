import {
  fetchRemoteBuilds,
  saveRemoteBuild,
} from '../services/persistence.remote';
import type {
  BuildSnapshot,
  BuildStorageMode,
} from '../services/persistence.service';
import {
  clearLocalBuilds,
  getDefaultBuildName,
  readBuilds,
  writeBuilds,
} from '../services/persistence.service';
import { areBuildsEqual } from './persistence.selectors';
import { isEmptyBuild } from './persistence.snapshot';

interface LoadBuildsParams {
  mode: BuildStorageMode;
  previousMode: BuildStorageMode | null;
  inMemorySlot1?: BuildSnapshot;
  /** Builds the account may hold; null when unlimited. */
  buildLimit: number | null;
  /** Told what became of the guest build when it reached the account. */
  onGuestMerge?: (outcome: GuestMergeOutcome) => void;
}

/** What the person is told once the guest build met the account. */
export type GuestMergeOutcome =
  | { kind: 'added'; slot: string; name: string }
  /** No room left in the account: the guest build was not kept. */
  | { kind: 'full'; name: string };

/** Where the guest build goes when its owner signs in. */
export type GuestBuildMerge =
  | { kind: 'none' }
  /** Untouched, already in the account, or no room left: dropped. */
  | { kind: 'drop'; reason: 'empty' | 'saved' | 'full' }
  | { kind: 'append'; slot: string };

/**
 * The guest build becomes a new build of the account when there is room
 * for it within the account's limit, otherwise it is dropped.
 */
export const resolveGuestBuildMerge = (
  guestBuild: BuildSnapshot | undefined,
  accountBuilds: Record<string, BuildSnapshot>,
  buildLimit: number | null,
): GuestBuildMerge => {
  if (!guestBuild) {
    return { kind: 'none' };
  }

  const builds = Object.values(accountBuilds);
  const isAlreadySaved = builds.some((build) =>
    areBuildsEqual(build, guestBuild),
  );
  const hasRoom = buildLimit === null || builds.length < buildLimit;
  if (isEmptyBuild(guestBuild)) return { kind: 'drop', reason: 'empty' };
  if (isAlreadySaved) return { kind: 'drop', reason: 'saved' };
  if (!hasRoom) return { kind: 'drop', reason: 'full' };

  return { kind: 'append', slot: String(builds.length + 1) };
};

export const loadBuilds = async ({
  mode,
  previousMode,
  inMemorySlot1,
  buildLimit,
  onGuestMerge,
}: LoadBuildsParams): Promise<Record<string, BuildSnapshot>> => {
  if (mode === 'local') {
    if (previousMode === 'remote' && inMemorySlot1) {
      writeBuilds({ ...readBuilds(), '1': inMemorySlot1 });
    }

    const guestBuild = readBuilds()['1'];
    return guestBuild ? { '1': guestBuild } : {};
  }

  const remoteBuilds = await fetchRemoteBuilds();
  const guestBuild = readBuilds()['1'];
  const merge = resolveGuestBuildMerge(guestBuild, remoteBuilds, buildLimit);

  if (merge.kind === 'append' && guestBuild) {
    // "Build 1" would now be wrong: the slot name takes over.
    const name =
      guestBuild.name === getDefaultBuildName('1')
        ? getDefaultBuildName(merge.slot)
        : guestBuild.name;
    try {
      const { saved } = await saveRemoteBuild(merge.slot, {
        ...guestBuild,
        name,
      });
      remoteBuilds[merge.slot] = saved;
      onGuestMerge?.({
        kind: 'added',
        slot: merge.slot,
        name: name ?? getDefaultBuildName(merge.slot),
      });
    } catch {
      // Kept in the browser: the next load tries again.
      return remoteBuilds;
    }
  }

  if (merge.kind === 'drop' && merge.reason === 'full' && guestBuild) {
    onGuestMerge?.({
      kind: 'full',
      name: guestBuild.name ?? getDefaultBuildName('1'),
    });
  }
  if (merge.kind !== 'none') {
    clearLocalBuilds();
  }
  return remoteBuilds;
};
