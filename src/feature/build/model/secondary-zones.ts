import type { Item } from '@/feature/item';

/**
 * Where a secondary item sits on the body. "orbit" is off the body: an item
 * that goes with the character (drones, modules) or one not yet classified.
 */
export type SecondaryZone =
  | 'eyes'
  | 'neck'
  | 'hand'
  | 'waist'
  | 'shoulder'
  | 'under'
  | 'orbit';

/** The secondary items of the game, by id (seeds 009 and 018). */
const ZONE_BY_ID: Record<string, SecondaryZone> = {
  // Eyes: glasses, monocle, eye patch.
  '415': 'eyes',
  '416': 'eyes',
  '417': 'eyes',
  '418': 'eyes',
  '419': 'eyes',
  '425': 'eyes',
  '449': 'eyes',
  // Neck: chains, collars, pendant, tie.
  '406': 'neck',
  '408': 'neck',
  '409': 'neck',
  '410': 'neck',
  '446': 'neck',
  '447': 'neck',
  // Hand: rings, bracelets, gloves, the yellow diamond.
  '400': 'hand',
  '401': 'hand',
  '403': 'hand',
  '420': 'hand',
  '437': 'hand',
  '438': 'hand',
  '439': 'hand',
  '440': 'hand',
  '441': 'hand',
  '442': 'hand',
  '443': 'hand',
  '450': 'hand',
  // Waist: belts, holster, first-aid kit, toolbox.
  '402': 'waist',
  '404': 'waist',
  '405': 'waist',
  '424': 'waist',
  '444': 'waist',
  '445': 'waist',
  // Shoulder and back: epaulettes, cape, jetpacks.
  '412': 'shoulder',
  '413': 'shoulder',
  '414': 'shoulder',
  '435': 'shoulder',
  '448': 'shoulder',
  // Under the feet: hoverboards.
  '426': 'under',
  '451': 'under',
};

/** For items added to the game later: the zone their name suggests. */
const ZONE_BY_NAME: readonly (readonly [RegExp, SecondaryZone])[] = [
  [/lunette|monocle|cache-?oeil/i, 'eyes'],
  [/collier|cha[iî]ne|pendentif|cravate/i, 'neck'],
  [/anneau|bague|chevali[eè]re|bracelet|gant|mitaine/i, 'hand'],
  [/ceinture|holster|trousse|bo[iî]te [àa] outils/i, 'waist'],
  [/[ée]paulette|cape|jetpack/i, 'shoulder'],
  [/overboard|^over-/i, 'under'],
];

export const getSecondaryZone = (
  item: Pick<Item, 'id' | 'name'>,
): SecondaryZone =>
  ZONE_BY_ID[item.id] ??
  ZONE_BY_NAME.find(([pattern]) => pattern.test(item.name))?.[1] ??
  'orbit';
