import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vite-plus/test';

interface JournalEntry {
  idx: number;
  when: number;
  tag: string;
}

const { entries } = JSON.parse(
  readFileSync(
    new URL('./migrations/meta/_journal.json', import.meta.url),
    'utf8',
  ),
) as { entries: ReadonlyArray<JournalEntry> };

describe('migration journal', () => {
  it('numbers the entries in order', () => {
    expect(entries.map((entry) => entry.idx)).toEqual(
      entries.map((_, index) => index),
    );
  });

  // The migrator applies only the entries newer than the last applied one
  // (`when > max(created_at)`). A migration dated before its predecessor
  // passes on an empty database (tests, previews) but is skipped in prod,
  // silently. drizzle-kit dates a new entry with the current time, while
  // some entries were dated ahead by hand: raise `when` above the previous
  // entry's when this fails.
  it.each(
    entries.slice(1).map((entry, index) => ({
      tag: entry.tag,
      when: entry.when,
      previous: entries[index]!,
    })),
  )('dates $tag after the entry before it', ({ tag, when, previous }) => {
    expect(
      when,
      `${tag} (${when}) must be dated after ${previous.tag} (${previous.when})`,
    ).toBeGreaterThan(previous.when);
  });
});
