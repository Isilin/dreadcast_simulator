import { describe, expect, it } from 'vite-plus/test';

import { RaceTypeValues } from '../../model/profile.types';
import { SILHOUETTE_ANCHORS } from './silhouette-anchors';

const PARTS = [
  'head',
  'chest',
  'legs',
  'feet',
  'leftHand',
  'rightHand',
] as const;

describe('SILHOUETTE_ANCHORS', () => {
  it('places every body part inside the image of every silhouette', () => {
    for (const race of RaceTypeValues) {
      for (const gender of ['male', 'female'] as const) {
        const anchors = SILHOUETTE_ANCHORS[race][gender];
        expect(anchors.ratio).toBeGreaterThan(0);
        for (const part of PARTS) {
          const [x, y] = anchors[part];
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(1);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(y).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('reads the body from top to bottom', () => {
    for (const race of RaceTypeValues) {
      for (const gender of ['male', 'female'] as const) {
        const { head, chest, legs, feet } = SILHOUETTE_ANCHORS[race][gender];
        expect(head[1]).toBeLessThan(chest[1]);
        expect(chest[1]).toBeLessThan(legs[1]);
        expect(legs[1]).toBeLessThan(feet[1]);
      }
    }
  });

  it('keeps the body inside its outline', () => {
    for (const race of RaceTypeValues) {
      for (const gender of ['male', 'female'] as const) {
        const { outline, head, feet } = SILHOUETTE_ANCHORS[race][gender];
        const [left, top, right, bottom] = outline;
        expect(left).toBeLessThan(right);
        expect(top).toBeLessThanOrEqual(head[1]);
        expect(feet[1]).toBeLessThanOrEqual(bottom);
      }
    }
  });
});
