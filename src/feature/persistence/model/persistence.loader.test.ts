import { describe, expect, it } from 'vite-plus/test';

import type { BuildSnapshot } from '../services/persistence.service';
import { resolveGuestBuildMerge } from './persistence.loader';
import {
  createBuildSnapshot,
  readBuildStoreState,
} from './persistence.snapshot';

const emptyBuild = createBuildSnapshot('1', readBuildStoreState());
const build = (drug: string): BuildSnapshot => ({ ...emptyBuild, drug });

describe('guest build at sign in', () => {
  it('becomes the next build of the account when there is room', () => {
    expect(
      resolveGuestBuildMerge(build('guest'), { '1': build('mine') }, 5),
    ).toEqual({ kind: 'append', slot: '2' });
    expect(resolveGuestBuildMerge(build('guest'), {}, 5)).toEqual({
      kind: 'append',
      slot: '1',
    });
  });

  it('is dropped when the free account is full', () => {
    const fullAccount = Object.fromEntries(
      ['1', '2', '3', '4', '5'].map((slot) => [slot, build(`mine-${slot}`)]),
    );

    expect(resolveGuestBuildMerge(build('guest'), fullAccount, 5)).toEqual({
      kind: 'drop',
      reason: 'full',
    });
    expect(resolveGuestBuildMerge(build('guest'), fullAccount, null)).toEqual({
      kind: 'append',
      slot: '6',
    });
  });

  it('is dropped when untouched or already in the account', () => {
    expect(resolveGuestBuildMerge(emptyBuild, {}, 5)).toEqual({
      kind: 'drop',
      reason: 'empty',
    });
    // Signing out copies slot 1 to the browser: signing back in must not
    // duplicate it.
    expect(
      resolveGuestBuildMerge(
        { ...build('mine'), name: 'Build 1' },
        { '1': { ...build('mine'), name: 'PvP' } },
        5,
      ),
    ).toEqual({ kind: 'drop', reason: 'saved' });
  });

  it('does nothing without a guest build', () => {
    expect(resolveGuestBuildMerge(undefined, {}, 5)).toEqual({ kind: 'none' });
  });
});
