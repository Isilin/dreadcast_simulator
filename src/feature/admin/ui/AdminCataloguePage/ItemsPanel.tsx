import { useMemo, useState, type FormEvent } from 'react';

import {
  emptyItem,
  ITEM_TYPE_LABELS,
  itemDraftFields,
  itemToDraft,
  showsWeaponFields,
} from '../../model/catalogue-form.rules';
import {
  useAdminItems,
  useDeleteItem,
  useSaveItem,
} from '../../services/catalog-admin.queries';
import type { CatalogItem, NewItem } from '../../services/catalog-admin.repo';
import base from '../AdminSubscriptionsPage/AdminSubscriptionsPage.module.css';
import styles from './AdminCataloguePage.module.css';
import {
  CatalogueBrowser,
  DeleteDialog,
  errorMessage,
  type Selection,
} from './CatalogueBrowser';
import {
  ImageField,
  NumberField,
  OptionalNumberField,
  Prerequisites,
  StatLines,
} from './CatalogueFields';

import { ItemTypeValues, type ItemType } from '@/feature/item';

interface ItemEditorProps {
  stored: CatalogItem | null;
  images: ReadonlyArray<string>;
  /** Set when the entry was just created, so the new form still says so. */
  justCreated?: boolean;
  onSaved: (id: string) => void;
  onDeleted: () => void;
}

const ItemEditor = ({
  stored,
  images,
  justCreated = false,
  onSaved,
  onDeleted,
}: ItemEditorProps) => {
  const isNew = stored === null;
  const initial = useMemo(
    () => (stored ? itemToDraft(stored) : emptyItem()),
    [stored],
  );
  const [draft, setDraft] = useState<NewItem>(initial);
  const save = useSaveItem();
  const remove = useDeleteItem();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const set = <K extends keyof NewItem>(key: K, value: NewItem[K]) =>
    setDraft((previous) => ({ ...previous, [key]: value }));
  const isDirty = JSON.stringify(draft) !== JSON.stringify(initial);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(
      isNew
        ? { kind: 'create', item: draft }
        : { kind: 'update', id: draft.id, fields: itemDraftFields(draft) },
      {
        onSuccess: (item) => {
          setDraft(itemToDraft(item));
          onSaved(item.id);
        },
      },
    );
  };

  return (
    <form className={`${base.panel} ${styles.editor}`} onSubmit={submit}>
      <h2 className={base.sectionTitle}>
        {isNew ? 'Nouvel équipement' : `${stored.name} · #${stored.id}`}
      </h2>

      <div className={base.fields}>
        {isNew ? (
          <label className={base.field}>
            <span>Identifiant</span>
            <input
              className={base.input}
              value={draft.id}
              onChange={(event) => set('id', event.target.value.trim())}
              pattern="[\w\-]{1,32}"
              required
            />
            <span className={base.fieldNote}>Celui du jeu, définitif.</span>
          </label>
        ) : null}
        <label className={base.field}>
          <span>Nom</span>
          <input
            className={base.input}
            value={draft.name}
            onChange={(event) => set('name', event.target.value)}
            maxLength={120}
            required
          />
        </label>
        <label className={base.field}>
          <span>Type</span>
          <select
            className={base.input}
            value={draft.type}
            onChange={(event) => set('type', event.target.value as ItemType)}
          >
            {ItemTypeValues.map((type) => (
              <option key={type} value={type}>
                {ITEM_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </label>
        <NumberField
          label="Tech"
          min={0}
          value={draft.tech}
          onChange={(value) => set('tech', value)}
        />
        <NumberField
          label="Intégrité"
          min={0}
          value={draft.integrity}
          onChange={(value) => set('integrity', value)}
        />
      </div>

      <ImageField
        value={draft.image}
        known={images}
        onChange={(value) => set('image', value)}
      />

      {showsWeaponFields(draft) ? (
        <fieldset className={styles.group}>
          <legend className={styles.legend}>Arme</legend>
          <div className={base.fields}>
            <OptionalNumberField
              label="Dégâts min"
              min={0}
              value={draft.min_damage}
              onChange={(value) => set('min_damage', value)}
            />
            <OptionalNumberField
              label="Dégâts max"
              min={0}
              value={draft.max_damage}
              onChange={(value) => set('max_damage', value)}
            />
            <OptionalNumberField
              label="Bonus de dégâts (0 à 5)"
              min={0}
              max={5}
              value={draft.damage_bonus}
              onChange={(value) => set('damage_bonus', value)}
            />
            <OptionalNumberField
              label="Mains (1 ou 2)"
              min={1}
              max={2}
              value={draft.hands}
              onChange={(value) => set('hands', value)}
            />
            <OptionalNumberField
              label="Portée"
              min={0}
              max={14}
              value={draft.reach}
              onChange={(value) => set('reach', value)}
            />
            <OptionalNumberField
              label="Coups par rafale"
              min={1}
              value={draft.hits_per_round}
              onChange={(value) => set('hits_per_round', value)}
            />
            <OptionalNumberField
              label="Soins min"
              min={0}
              value={draft.min_heal}
              onChange={(value) => set('min_heal', value)}
            />
            <OptionalNumberField
              label="Soins max"
              min={0}
              value={draft.max_heal}
              onChange={(value) => set('max_heal', value)}
            />
          </div>
        </fieldset>
      ) : null}

      <StatLines
        legend="Effets"
        hint="Bonus ou malus de l’équipement porté (jamais 0)."
        lines={draft.item_effect}
        onChange={(lines) => set('item_effect', lines)}
      />

      <Prerequisites
        lists={{
          stats: draft.item_prerequisite,
          titles: draft.item_prerequisite_title,
          implants: draft.item_prerequisite_implant,
          races: draft.item_prerequisite_race,
        }}
        onChange={(lists) =>
          setDraft((previous) => ({
            ...previous,
            item_prerequisite: [...lists.stats],
            item_prerequisite_title: [...lists.titles],
            item_prerequisite_implant: [...lists.implants],
            item_prerequisite_race: [...lists.races],
          }))
        }
      />

      <div className={base.actions}>
        <button
          type="submit"
          className={base.primary}
          disabled={save.isPending || (!isNew && !isDirty)}
        >
          {save.isPending ? 'Envoi…' : isNew ? 'Créer' : 'Enregistrer'}
        </button>
        {isDirty ? (
          <button
            type="button"
            className={base.secondary}
            onClick={() => {
              save.reset();
              setDraft(initial);
            }}
          >
            Annuler les changements
          </button>
        ) : null}
        {isNew ? null : (
          <button
            type="button"
            className={base.danger}
            onClick={() => {
              remove.reset();
              setConfirmDelete(true);
            }}
          >
            Supprimer
          </button>
        )}
        {save.isError ? (
          <p className={base.error} role="alert">
            {errorMessage(save.error)}
          </p>
        ) : null}
        {save.isSuccess && !isDirty ? (
          <output className={base.success}>Enregistré.</output>
        ) : justCreated && !isDirty ? (
          <output className={base.success}>Créé.</output>
        ) : null}
      </div>

      {stored ? (
        <DeleteDialog
          open={confirmDelete}
          title="Supprimer cet équipement ?"
          description={`${stored.name} (#${stored.id}) disparaît du catalogue, avec ses effets et ses prérequis. Les builds qui le portaient le perdent à leur prochaine ouverture.`}
          isPending={remove.isPending}
          error={remove.error}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() =>
            remove.mutate(stored.id, {
              onSuccess: () => {
                setConfirmDelete(false);
                onDeleted();
              },
            })
          }
        />
      ) : null}
    </form>
  );
};

export const ItemsPanel = () => {
  const items = useAdminItems();
  const [selection, setSelection] = useState<Selection | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const select = (next: Selection | null) => {
    setCreatedId(null);
    setSelection(next);
  };
  const images = useMemo(
    () => [...new Set((items.data ?? []).map((item) => item.image))].sort(),
    [items.data],
  );

  const stored =
    selection?.kind === 'stored'
      ? (items.data?.find((item) => item.id === selection.id) ?? null)
      : null;
  const editorKey =
    selection?.kind === 'stored' ? `item-${selection.id}` : 'item-new';

  return (
    <CatalogueBrowser
      noun="équipement"
      entries={items.data}
      isPending={items.isPending}
      error={items.error}
      selection={selection}
      onSelect={select}
    >
      {selection && (selection.kind === 'new' || stored) ? (
        <ItemEditor
          // A fresh form for each entry; a refetch keeps the edits under way.
          key={editorKey}
          stored={stored}
          images={images}
          justCreated={
            selection.kind === 'stored' && selection.id === createdId
          }
          onSaved={(id) => {
            if (selection.kind === 'new') setCreatedId(id);
            setSelection({ kind: 'stored', id });
          }}
          onDeleted={() => select(null)}
        />
      ) : null}
    </CatalogueBrowser>
  );
};
