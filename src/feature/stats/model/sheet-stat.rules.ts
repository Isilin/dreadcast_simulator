import { isDiveStat, type DiveStat } from './dive.rules';
import { isFightStat, type FightStat } from './fight.rules';

import type { Stat } from '@/domain';

/** Stats worked out from the attributes, on top of those of the domain. */
export type DerivedStat = DiveStat | FightStat;

/** Everything a line of the stat sheet can show. */
export type SheetStat = Stat | DerivedStat;

export const isDerivedStat = (stat: SheetStat): stat is DerivedStat =>
  isDiveStat(stat) || isFightStat(stat);
