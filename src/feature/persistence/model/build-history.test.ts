import { describe, expect, it } from 'vite-plus/test';

import { createHistory, recordEdit, redoEdit, undoEdit } from './build-history';

describe('build history', () => {
  it('undoes edits one at a time, newest first', () => {
    const history = recordEdit(recordEdit(createHistory('a'), 'b'), 'c');

    const once = undoEdit(history);
    expect(once.present).toBe('b');
    expect(undoEdit(once).present).toBe('a');
  });

  it('redoes what was undone, and forgets it on a new edit', () => {
    const undone = undoEdit(recordEdit(createHistory('a'), 'b'));

    expect(redoEdit(undone).present).toBe('b');
    expect(recordEdit(undone, 'c').future).toEqual([]);
  });

  it('keeps the same history when there is nothing to undo or redo', () => {
    const history = createHistory('a');

    expect(undoEdit(history)).toBe(history);
    expect(redoEdit(history)).toBe(history);
  });

  it('keeps only the latest edits', () => {
    let history = createHistory(0);
    for (let step = 1; step <= 5; step += 1) {
      history = recordEdit(history, step, 3);
    }

    expect(history.past).toEqual([2, 3, 4]);
  });
});
