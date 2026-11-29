export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface SaveQueueState {
  status: SaveStatus;
  /** Slots whose last save failed, and nothing newer saved them since. */
  failedSlots: ReadonlySet<string>;
}

/** Outcome of a save: the snapshot actually sent, and the server answer. */
export interface SaveResult<Snapshot, Saved> {
  snapshot: Snapshot;
  saved: Saved;
}

export interface SaveQueue<Snapshot, Saved> {
  /**
   * Queues the latest state of a slot. It replaces a state of the same slot
   * still waiting to be sent: every snapshot is the whole build, so only the
   * last one matters. Resolves with the save that carried it (or a newer one
   * of the same slot), rejects when that save failed.
   */
  enqueue: (
    slot: string,
    snapshot: Snapshot,
  ) => Promise<SaveResult<Snapshot, Saved>>;
  /** Resolves once everything queued so far has been sent (or has failed). */
  idle: () => Promise<void>;
  getState: () => SaveQueueState;
  subscribe: (listener: (state: SaveQueueState) => void) => () => void;
}

interface Waiter<Snapshot, Saved> {
  resolve: (result: SaveResult<Snapshot, Saved>) => void;
  reject: (error: unknown) => void;
}

interface QueuedSave<Snapshot, Saved> {
  snapshot: Snapshot;
  waiters: Waiter<Snapshot, Saved>[];
}

/**
 * Sends the saves one at a time, in order: a slower request can never land
 * after a newer one and overwrite it.
 */
export const createSaveQueue = <Snapshot, Saved>(
  send: (slot: string, snapshot: Snapshot) => Promise<Saved>,
): SaveQueue<Snapshot, Saved> => {
  const queued = new Map<string, QueuedSave<Snapshot, Saved>>();
  const failed = new Set<string>();
  const listeners = new Set<(state: SaveQueueState) => void>();
  const idleWaiters: (() => void)[] = [];
  let inFlight = false;
  let state: SaveQueueState = { status: 'idle', failedSlots: new Set() };

  const setState = (status: SaveStatus) => {
    state = { status, failedSlots: new Set(failed) };
    listeners.forEach((listener) => listener(state));
  };

  const settle = () => {
    if (inFlight || queued.size > 0) {
      return;
    }
    setState(failed.size > 0 ? 'error' : 'saved');
    idleWaiters.splice(0).forEach((resolve) => resolve());
  };

  const pump = () => {
    if (inFlight) {
      return;
    }
    const next = queued.entries().next();
    if (next.done) {
      settle();
      return;
    }

    const [slot, { snapshot, waiters }] = next.value;
    queued.delete(slot);
    inFlight = true;
    setState('saving');

    send(slot, snapshot)
      .then(
        (saved) => {
          failed.delete(slot);
          waiters.forEach(({ resolve }) => resolve({ snapshot, saved }));
        },
        (error: unknown) => {
          // A newer state of the slot, already queued, will be sent anyway.
          if (!queued.has(slot)) {
            failed.add(slot);
          }
          waiters.forEach(({ reject }) => reject(error));
        },
      )
      .finally(() => {
        inFlight = false;
        pump();
      });
  };

  const enqueue = (slot: string, snapshot: Snapshot) =>
    new Promise<SaveResult<Snapshot, Saved>>((resolve, reject) => {
      const waiters = queued.get(slot)?.waiters ?? [];
      // Re-inserted at the end: the slots are saved in the order of their
      // last change.
      queued.delete(slot);
      queued.set(slot, {
        snapshot,
        waiters: [...waiters, { resolve, reject }],
      });
      failed.delete(slot);
      pump();
    });

  return {
    enqueue,
    idle: () =>
      inFlight || queued.size > 0
        ? new Promise<void>((resolve) => idleWaiters.push(resolve))
        : Promise.resolve(),
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
};
