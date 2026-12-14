import { describe, expect, it } from 'vite-plus/test';

import {
  BOOT_GAUGE_CATCH_UP_MS,
  BOOT_GAUGE_HOLD,
  BOOT_GAUGE_UNLOADED,
  BOOT_TIMELINE,
  BOOT_TIMELINE_REDUCED,
  BOOT_TIMELINE_SHORT,
  bootGauge,
  bootTimecode,
  decodeLabel,
  lineStart,
  phaseProgress,
  remainingBootTime,
  stepGauge,
} from './boot.rules';

describe('remainingBootTime', () => {
  it('waits for the readout when the app is ready early', () => {
    expect(remainingBootTime(300, BOOT_TIMELINE)).toBe(
      BOOT_TIMELINE.minVisibleMs - 300,
    );
  });

  it('adds no delay once the readout has played', () => {
    expect(
      remainingBootTime(BOOT_TIMELINE.minVisibleMs + 1, BOOT_TIMELINE),
    ).toBe(0);
  });

  it('holds a shorter time without movement', () => {
    expect(remainingBootTime(0, BOOT_TIMELINE_REDUCED)).toBeLessThan(
      remainingBootTime(0, BOOT_TIMELINE),
    );
  });
});

describe('timeline', () => {
  it('completes the last status before the screen may leave', () => {
    for (const timeline of [
      BOOT_TIMELINE,
      BOOT_TIMELINE_REDUCED,
      BOOT_TIMELINE_SHORT,
    ]) {
      expect(lineStart(3, timeline) + timeline.statusDelayMs).toBeLessThan(
        timeline.minVisibleMs,
      );
    }
  });

  it('gets the short reconnection over within 0.8 s', () => {
    expect(
      BOOT_TIMELINE_SHORT.minVisibleMs + BOOT_TIMELINE_SHORT.exitMs,
    ).toBeLessThanOrEqual(800);
  });
});

describe('phaseProgress', () => {
  it('runs from 0 to 1 over the phase', () => {
    expect(phaseProgress(50, 100, 200)).toBe(0);
    expect(phaseProgress(200, 100, 200)).toBe(0.5);
    expect(phaseProgress(900, 100, 200)).toBe(1);
  });

  it('completes at once a phase without duration', () => {
    expect(phaseProgress(100, 100, 0)).toBe(1);
  });
});

describe('bootGauge', () => {
  it('eases out to the holding point and stays there', () => {
    expect(bootGauge(0, BOOT_TIMELINE)).toBe(0);
    expect(bootGauge(BOOT_TIMELINE.gaugeMs / 2, BOOT_TIMELINE)).toBeGreaterThan(
      BOOT_GAUGE_HOLD / 2,
    );
    expect(bootGauge(BOOT_TIMELINE.gaugeMs * 3, BOOT_TIMELINE)).toBe(
      BOOT_GAUGE_HOLD,
    );
  });
});

describe('stepGauge', () => {
  it('follows the timed gauge under the ceiling', () => {
    expect(
      stepGauge(0.3, { now: 0.34, before: 0.3 }, BOOT_GAUGE_HOLD, 16),
    ).toBe(0.34);
  });

  it('stops at what has loaded, whatever the clock says', () => {
    expect(
      stepGauge(
        BOOT_GAUGE_UNLOADED,
        { now: 0.85, before: 0.84 },
        BOOT_GAUGE_UNLOADED,
        16,
      ),
    ).toBe(BOOT_GAUGE_UNLOADED);
  });

  it('catches up smoothly once the ceiling lifts', () => {
    const next = stepGauge(
      BOOT_GAUGE_UNLOADED,
      { now: 0.85, before: 0.84 },
      BOOT_GAUGE_HOLD,
      90,
    );
    expect(next).toBeCloseTo(BOOT_GAUGE_UNLOADED + 90 / BOOT_GAUGE_CATCH_UP_MS);
    expect(next).toBeLessThan(0.85);
  });

  it('never goes back', () => {
    expect(
      stepGauge(0.7, { now: 0.5, before: 0.49 }, BOOT_GAUGE_HOLD, 16),
    ).toBe(0.7);
  });
});

describe('bootTimecode', () => {
  it('counts hours, minutes, seconds and film frames', () => {
    expect(bootTimecode(0)).toBe('00:00:00:00');
    expect(bootTimecode(2500)).toBe('00:00:02:12');
    expect(bootTimecode(61_000)).toBe('00:01:01:00');
  });
});

describe('decodeLabel', () => {
  const label = 'GLACE active';

  it('shows the settled part and a few scrambled characters ahead', () => {
    const decoded = decodeLabel(label, 0.5, () => 0);
    expect(decoded.startsWith('GLACE ')).toBe(true);
    expect(decoded).toHaveLength(10);
    expect(decoded).not.toBe(label.slice(0, 10));
  });

  it('keeps the spaces between words', () => {
    expect(decodeLabel(label, 0.25, () => 0)[5]).toBe(' ');
  });

  it('is the label itself once decoded', () => {
    expect(decodeLabel(label, 1)).toBe(label);
  });
});
