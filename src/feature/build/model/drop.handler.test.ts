import { describe, expect, it, vi } from 'vite-plus/test';

import type { WorkbenchDragData, WorkbenchDropTarget } from './drag-drop.types';
import {
  handleDrop,
  type DropHandlerActions,
  type DropHandlerArgs,
} from './drop.handler';

import type { Item } from '@/feature/item';
import type { Kit } from '@/feature/kit';

const item: Item = {
  id: 'item-1',
  name: 'Casque léger',
  image: '/casque.webp',
  tech: 2,
  integrity: 90,
  type: 'head',
};

const kit: Kit = {
  id: 'kit-1',
  name: 'Blindage',
  tech: 3,
  type: 'head',
  damageBonus: 0,
  integrityBonus: 0,
  reachBonus: 0,
  effects: [],
};

const drug = {
  id: 'drug-1',
  name: 'Stimulant',
  image: '/stimulant.webp',
  sideEffects: [],
};

const createActions = (): DropHandlerActions => ({
  setItem: vi.fn(),
  addKit: vi.fn(),
  setDrug: vi.fn(),
});

const createArgs = (
  actions: DropHandlerActions,
  dragData: WorkbenchDragData | null,
  dropData: WorkbenchDropTarget | null,
  overrides: Partial<
    Pick<DropHandlerArgs, 'activeItem' | 'remainingTech'>
  > = {},
): DropHandlerArgs => ({
  dragData,
  dropData,
  activeItem: null,
  remainingTech: 100,
  ...overrides,
  ...actions,
});

describe('handleDrop', () => {
  it('rejects missing or incompatible drop data without mutation', () => {
    const actions = createActions();

    expect(handleDrop(createArgs(actions, null, null))).toEqual({
      message: 'Élément non déplacé.',
    });
    expect(
      handleDrop(
        createArgs(
          actions,
          { kind: 'item', item },
          { kind: 'item-slot', spot: 'chest' },
        ),
      ),
    ).toEqual({
      message: 'Casque léger se porte sur Tête.',
      refused: true,
    });
    expect(actions.setItem).not.toHaveBeenCalled();
  });

  it('equips compatible items and selects their slot', () => {
    const actions = createActions();

    const result = handleDrop(
      createArgs(
        actions,
        { kind: 'item', item },
        { kind: 'item-slot', spot: 'head' },
      ),
    );

    expect(result).toEqual({
      message: 'Casque léger équipé sur Tête.',
      nextSpot: 'head',
    });
    expect(actions.setItem).toHaveBeenCalledWith('head', item);
  });

  it('adds kits only when active item type matches', () => {
    const actions = createActions();
    const dragData = { kind: 'kit', kit } as const;

    const result = handleDrop(
      createArgs(
        actions,
        dragData,
        { kind: 'kit-rack', spot: 'head' },
        {
          activeItem: item,
        },
      ),
    );

    expect(result).toEqual({
      message: 'Blindage ajouté à Tête.',
      nextSpot: 'head',
    });
    expect(actions.addKit).toHaveBeenCalledWith('head', kit);

    const rejected = handleDrop(
      createArgs(
        actions,
        dragData,
        { kind: 'kit-rack', spot: 'chest' },
        {
          activeItem: { ...item, type: 'chest' },
        },
      ),
    );
    expect(rejected).toEqual({
      message: 'Blindage ne va pas sur Casque léger.',
      refused: true,
    });
  });

  it('refuses a kit costing more tech than the item has left', () => {
    const actions = createActions();

    const result = handleDrop(
      createArgs(
        actions,
        { kind: 'kit', kit },
        { kind: 'kit-rack', spot: 'head' },
        { activeItem: item, remainingTech: 2 },
      ),
    );

    expect(result).toEqual({
      message:
        'Tech insuffisante : ce kit demande 3, il reste 2 sur l’équipement.',
      refused: true,
    });
    expect(actions.addKit).not.toHaveBeenCalled();
  });

  it('activates drugs on the drug slot', () => {
    const actions = createActions();

    const drugResult = handleDrop(
      createArgs(actions, { kind: 'drug', drug }, { kind: 'drug-slot' }),
    );
    expect(drugResult).toEqual({ message: 'Stimulant activée.' });
    expect(actions.setDrug).toHaveBeenCalledWith('drug-1');
  });

  it('says where a refused element goes', () => {
    const actions = createActions();

    expect(
      handleDrop(
        createArgs(
          actions,
          { kind: 'drug', drug },
          { kind: 'item-slot', spot: 'head' },
        ),
      ),
    ).toEqual({
      message: 'Stimulant se prend sur l’emplacement drogue.',
      refused: true,
    });
    expect(
      handleDrop(
        createArgs(actions, { kind: 'item', item }, { kind: 'drug-slot' }),
      ),
    ).toEqual({ message: 'Casque léger se porte sur Tête.', refused: true });
    expect(actions.setDrug).not.toHaveBeenCalled();
    expect(actions.setItem).not.toHaveBeenCalled();
  });
});
