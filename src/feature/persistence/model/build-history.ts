/** Edits kept for undo: enough for a session of trials, bounded in memory. */
export const HISTORY_LIMIT = 50;

/**
 * Undo and redo stacks of a build. `past` ends with the state before the
 * last edit, `future` with the state the next redo brings back.
 */
export interface History<T> {
  past: T[];
  present: T;
  future: T[];
}

export const createHistory = <T>(present: T): History<T> => ({
  past: [],
  present,
  future: [],
});

/** A new edit: the state before it can be undone, nothing can be redone. */
export const recordEdit = <T>(
  history: History<T>,
  next: T,
  limit = HISTORY_LIMIT,
): History<T> => ({
  past: [...history.past, history.present].slice(-limit),
  present: next,
  future: [],
});

/** Back one edit; the same history when there is none. */
export const undoEdit = <T>(history: History<T>): History<T> => {
  const previous = history.past.at(-1);
  if (previous === undefined) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [...history.future, history.present],
  };
};

/** Forward one undone edit; the same history when there is none. */
export const redoEdit = <T>(history: History<T>): History<T> => {
  const next = history.future.at(-1);
  if (next === undefined) return history;
  return {
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(0, -1),
  };
};
