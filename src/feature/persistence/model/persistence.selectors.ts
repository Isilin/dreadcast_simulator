import type {
  BuildSnapshot,
  BuildStorageMode,
} from '../services/persistence.service';
import {
  AUTHENTICATED_FREE_SLOTS,
  GUEST_SLOTS,
  getDefaultBuildName,
} from '../services/persistence.service';

import { DEFAULT_DRUG_BOOST } from '@/feature/drug/model/drug.types';

/**
 * Normalizes a slot coming from the URL or sessionStorage.
 */
export const parseSlot = (
  value: string | number | null | undefined,
): string | null => {
  if (value === null || value === undefined) return null;
  const slot = Number(value);
  return Number.isInteger(slot) && slot > 0 ? String(slot) : null;
};

/**
 * Explicit slot (e.g. after a copy from the Communauté) first, then the last
 * slot used in this tab, then slot 1.
 */
export const resolveInitialSlot = (
  initialSlot: string | number | null | undefined,
  lastActiveSlot: string | null | undefined,
): string => parseSlot(initialSlot) ?? parseSlot(lastActiveSlot) ?? '1';

interface GetBuildSlotsParams {
  mode: BuildStorageMode;
  hasUnlimitedSlots: boolean;
  builds: Record<string, BuildSnapshot>;
}

export const getBuildSlots = ({
  mode,
  hasUnlimitedSlots,
  builds,
}: GetBuildSlotsParams): string[] => {
  if (mode === 'local' || !hasUnlimitedSlots) {
    const slotCount = mode === 'local' ? GUEST_SLOTS : AUTHENTICATED_FREE_SLOTS;
    return Array.from({ length: slotCount }, (_, index) => String(index + 1));
  }

  const existingSlotNumbers = Object.keys(builds)
    .map((slot) => Number.parseInt(slot, 10))
    .filter((slot) => Number.isInteger(slot) && slot > 0);
  const maxExistingSlot =
    existingSlotNumbers.length > 0 ? Math.max(...existingSlotNumbers) : 0;
  // The builds and one empty slot after them: no disabled placeholders up to
  // the free plan's 5, which an unlimited account will never hit.
  const totalVisibleSlots = maxExistingSlot + 1;

  return Array.from({ length: totalVisibleSlots }, (_, index) =>
    String(index + 1),
  );
};

export const getBuildNameForSlot = (
  builds: Record<string, BuildSnapshot>,
  slot: string,
): string => {
  const persistedName = builds[slot]?.name?.trim();
  return persistedName && persistedName.length > 0
    ? persistedName
    : getDefaultBuildName(slot);
};

/**
 * Slots that can be opened: the existing builds and the next free slot.
 * The server keeps the slots without gaps, so a build started further away
 * would land in the next free slot anyway.
 */
export const getSelectableSlots = (
  slots: string[],
  builds: Record<string, BuildSnapshot>,
): string[] => {
  const nextFreeSlot = Object.keys(builds).length + 1;
  return slots.filter((slot) => Number.parseInt(slot, 10) <= nextFreeSlot);
};

/** JSON with sorted object keys: Postgres jsonb does not keep their order. */
const stableStringify = (value: unknown): string =>
  JSON.stringify(value, (_key, nested: unknown) =>
    nested && typeof nested === 'object' && !Array.isArray(nested)
      ? Object.fromEntries(
          Object.entries(nested).sort(([a], [b]) => a.localeCompare(b)),
        )
      : nested,
  );

const buildContent = (build: BuildSnapshot) =>
  stableStringify({
    profile: build.profile,
    implants: build.implants,
    items: build.items,
    kits: build.kits,
    drug: build.drug ?? null,
    drugBoost: build.drugBoost ?? DEFAULT_DRUG_BOOST,
    titles: build.titles ?? [],
  });

/** Same equipment, implants, profile, drug and titles (name and date aside). */
export const areBuildsEqual = (
  previousBuild: BuildSnapshot | null | undefined,
  nextBuild: BuildSnapshot | null | undefined,
): boolean => {
  if (!previousBuild || !nextBuild) return previousBuild === nextBuild;

  return buildContent(previousBuild) === buildContent(nextBuild);
};

/** Same content and same name: nothing left to save. */
export const isSameBuild = (
  previousBuild: BuildSnapshot | null | undefined,
  nextBuild: BuildSnapshot | null | undefined,
): boolean =>
  areBuildsEqual(previousBuild, nextBuild) &&
  previousBuild?.name === nextBuild?.name;
