import { describe, expect, it } from 'vite-plus/test';

import { getSecondaryZone } from './secondary-zones';

describe('getSecondaryZone', () => {
  it('places the known items by id', () => {
    expect(getSecondaryZone({ id: '419', name: 'Cache-oeil' })).toBe('eyes');
    expect(getSecondaryZone({ id: '445', name: 'Holster' })).toBe('waist');
    expect(getSecondaryZone({ id: '426', name: 'Overboard' })).toBe('under');
  });

  it('places a new item by its name', () => {
    expect(getSecondaryZone({ id: '999', name: 'Lunettes polarisées' })).toBe(
      'eyes',
    );
    expect(getSecondaryZone({ id: '998', name: 'Bracelet néon' })).toBe('hand');
  });

  it('puts drones, modules and unknown items in orbit', () => {
    expect(getSecondaryZone({ id: '427', name: 'Drone AXXXN' })).toBe('orbit');
    expect(getSecondaryZone({ id: '997', name: 'Objet mystère' })).toBe(
      'orbit',
    );
  });
});
