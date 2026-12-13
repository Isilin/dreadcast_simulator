import { describe, expect, it } from 'vite-plus/test';

import {
  containBox,
  leaderPath,
  pointInBox,
  reticlePath,
  sideBracketsPath,
  sparklesPath,
} from './body-targets.rules';

describe('body targets geometry', () => {
  it('fits the image in its box like background-size: contain', () => {
    expect(
      containBox({ left: 0, top: 0, width: 200, height: 400 }, 0.5),
    ).toEqual({ left: 0, top: 0, width: 200, height: 400 });
    expect(
      containBox({ left: 0, top: 0, width: 400, height: 400 }, 0.5),
    ).toEqual({ left: 100, top: 0, width: 200, height: 400 });
  });

  it('places a body point in the image box', () => {
    expect(
      pointInBox({ left: 100, top: 0, width: 200, height: 400 }, [0.5, 0.25]),
    ).toEqual({ x: 200, y: 100 });
  });

  it('runs level out of the card, then to the near edge of the reticle', () => {
    expect(leaderPath({ x: 10, y: 50 }, { x: 110, y: 80 }, 20)).toBe(
      'M10 50 H30 L100 80',
    );
    expect(leaderPath({ x: 300, y: 50 }, { x: 110, y: 80 }, 20)).toBe(
      'M300 50 H280 L120 80',
    );
  });

  it('draws four corner brackets', () => {
    expect(reticlePath({ x: 0, y: 0 }, 10).split('M')).toHaveLength(5);
  });

  it('draws two closed sparkles, the small one up and to the right', () => {
    const path = sparklesPath({ x: 50, y: 50 }, 20);
    expect(path.match(/Z/g)).toHaveLength(2);
    expect(path.startsWith('M50 40 ')).toBe(true);
    expect(path).toContain('M59 36.5 ');
  });

  it('brackets the sides of a box around its middle', () => {
    const path = sideBracketsPath({ left: 0, top: 0, width: 100, height: 200 });
    expect(path.split('M')).toHaveLength(3);
    expect(path).toContain('V160');
  });
});
