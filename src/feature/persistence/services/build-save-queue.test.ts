import { describe, expect, it } from 'vite-plus/test';

import { createSaveQueue } from './build-save-queue';

interface PendingSend {
  slot: string;
  snapshot: string;
  resolve: (saved: string) => void;
  reject: (error: unknown) => void;
}

/** A queue whose requests stay pending until the test settles them. */
const setup = () => {
  const sends: PendingSend[] = [];
  const queue = createSaveQueue<string, string>(
    (slot, snapshot) =>
      new Promise<string>((resolve, reject) => {
        sends.push({ slot, snapshot, resolve, reject });
      }),
  );
  return { queue, sends };
};

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('save queue', () => {
  it('sends one request at a time, in order', async () => {
    const { queue, sends } = setup();

    const first = queue.enqueue('1', 'a');
    const second = queue.enqueue('2', 'b');
    expect(sends.map((send) => send.slot)).toEqual(['1']);

    sends[0].resolve('saved a');
    await expect(first).resolves.toEqual({ snapshot: 'a', saved: 'saved a' });
    await flush();
    expect(sends.map((send) => send.slot)).toEqual(['1', '2']);

    sends[1].resolve('saved b');
    await expect(second).resolves.toEqual({ snapshot: 'b', saved: 'saved b' });
  });

  it('keeps only the latest waiting state of a slot', async () => {
    const { queue, sends } = setup();

    const inFlight = queue.enqueue('1', 'v1');
    const replaced = queue.enqueue('1', 'v2');
    const latest = queue.enqueue('1', 'v3');

    sends[0].resolve('saved v1');
    await expect(inFlight).resolves.toMatchObject({ snapshot: 'v1' });
    await flush();

    expect(sends.map((send) => send.snapshot)).toEqual(['v1', 'v3']);
    sends[1].resolve('saved v3');
    // The replaced state resolves with the save that superseded it.
    await expect(replaced).resolves.toEqual({
      snapshot: 'v3',
      saved: 'saved v3',
    });
    await expect(latest).resolves.toEqual({
      snapshot: 'v3',
      saved: 'saved v3',
    });
  });

  it('reports failures until a new save of the slot works', async () => {
    const { queue, sends } = setup();
    const states: string[] = [];
    queue.subscribe((state) =>
      states.push(`${state.status}:${[...state.failedSlots].join(',')}`),
    );

    const save = queue.enqueue('1', 'a');
    sends[0].reject(new Error('offline'));
    await expect(save).rejects.toThrow('offline');
    await flush();

    expect(queue.getState().status).toBe('error');
    expect([...queue.getState().failedSlots]).toEqual(['1']);

    const retry = queue.enqueue('1', 'a');
    expect(sends[1]).toMatchObject({ slot: '1', snapshot: 'a' });
    sends[1].resolve('saved a');
    await retry;
    await queue.idle();

    expect(queue.getState()).toEqual({
      status: 'saved',
      failedSlots: new Set(),
    });
    expect(states).toEqual(['saving:', 'error:1', 'saving:', 'saved:']);
  });

  it('does not report a failure already superseded by a newer state', async () => {
    const { queue, sends } = setup();

    const stale = queue.enqueue('1', 'old');
    const fresh = queue.enqueue('1', 'new');
    sends[0].reject(new Error('timeout'));
    await expect(stale).rejects.toThrow('timeout');
    await flush();

    expect(queue.getState().failedSlots.size).toBe(0);
    sends[1].resolve('saved new');
    await expect(fresh).resolves.toMatchObject({ snapshot: 'new' });
  });

  it('waits for the queued saves before resolving idle', async () => {
    const { queue, sends } = setup();
    let isIdle = false;

    await queue.idle();
    void queue.enqueue('1', 'a');
    void queue.enqueue('2', 'b');
    void queue.idle().then(() => {
      isIdle = true;
    });

    sends[0].resolve('saved a');
    await flush();
    expect(isIdle).toBe(false);

    sends[1].resolve('saved b');
    await flush();
    expect(isIdle).toBe(true);
  });
});
