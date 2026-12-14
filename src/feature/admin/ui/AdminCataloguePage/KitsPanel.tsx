import { useMemo, useState, type FormEvent } from 'react';

import {
  emptyKit,
  ITEM_TYPE_LABELS,
  kitDraftFields,
  kitToDraft,
} from '../../model/catalogue-form.rules';
import {
  useAdminKits,
  useDeleteKit,
  useSaveKit,
} from '../../services/catalog-admin.queries';
import type { CatalogKit, NewKit } from '../../services/catalog-admin.repo';
import base from '../AdminSubscriptionsPage/AdminSubscriptionsPage.module.css';
import styles from './AdminCataloguePage.module.css';
import {
  CatalogueBrowser,
  DeleteDialog,
  errorMessage,
  type Selection,
} from './CatalogueBrowser';
import { NumberField, Prerequisites, StatLines } from './CatalogueFields';

import { ItemTypeValues, type ItemType } from '@/feature/item';

interface KitEditorProps {
  stored: CatalogKit | null;
  /** Set when the entry was just created, so the new form still says so. */
  justCreated?: boolean;
  onSaved: (id: string) => void;
  onDeleted: () => void;
}

const KitEditor = ({
  stored,
  justCreated = false,
  onSaved,
  onDeleted,
}: KitEditorProps) => {
  const isNew = stored === null;
  const initial = useMemo(
    () => (stored ? kitToDraft(stored) : emptyKit()),
    [stored],
  );
  const [draft, setDraft] = useState<NewKit>(initial);
  const save = useSaveKit();
  const remove = useDeleteKit();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const set = <K extends keyof NewKit>(key: K, value: NewKit[K]) =>
    setDraft((previous) => ({ ...previous, [key]: value }));
  const isDirty = JSON.stringify(draft) !== JSON.stringify(initial);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(
      isNew
        ? { kind: 'create', kit: draft }
        : { kind: 'update', id: draft.id, fields: kitDraftFields(draft) },
      {
        onSuccess: (kit) => {
          setDraft(kitToDraft(kit));
          onSaved(kit.id);
        },
      },
    );
  };

  return (
    <form className={`${base.panel} ${styles.editor}`} onSubmit={submit}>
      <h2 className={base.sectionTitle}>
        {isNew ? 'Nouveau kit' : `${stored.name} · #${stored.id}`}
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
          <span>Pour le type</span>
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
          label="Bonus de dégâts (−10 à 10)"
          min={-10}
          max={10}
          value={draft.damage_bonus}
          onChange={(value) => set('damage_bonus', value)}
        />
        <NumberField
          label="Bonus d’intégrité (−100 à 100)"
          min={-100}
          max={100}
          value={draft.integrity_bonus}
          onChange={(value) => set('integrity_bonus', value)}
        />
        <NumberField
          label="Bonus de portée (−5 à 5)"
          min={-5}
          max={5}
          value={draft.reach_bonus}
          onChange={(value) => set('reach_bonus', value)}
        />
      </div>

      <StatLines
        legend="Effets"
        hint="Bonus ou malus du kit installé (jamais 0)."
        lines={draft.kit_effect}
        onChange={(lines) => set('kit_effect', lines)}
      />

      <Prerequisites
        lists={{
          stats: draft.kit_prerequisite,
          titles: draft.kit_prerequisite_title,
          implants: draft.kit_prerequisite_implant,
          races: draft.kit_prerequisite_race,
        }}
        onChange={(lists) =>
          setDraft((previous) => ({
            ...previous,
            kit_prerequisite: [...lists.stats],
            kit_prerequisite_title: [...lists.titles],
            kit_prerequisite_implant: [...lists.implants],
            kit_prerequisite_race: [...lists.races],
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
          title="Supprimer ce kit ?"
          description={`${stored.name} (#${stored.id}) disparaît du catalogue, avec ses effets et ses prérequis. Les builds qui l’avaient installé le perdent à leur prochaine ouverture.`}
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

export const KitsPanel = () => {
  const kits = useAdminKits();
  const [selection, setSelection] = useState<Selection | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const select = (next: Selection | null) => {
    setCreatedId(null);
    setSelection(next);
  };

  const stored =
    selection?.kind === 'stored'
      ? (kits.data?.find((kit) => kit.id === selection.id) ?? null)
      : null;
  const editorKey =
    selection?.kind === 'stored' ? `kit-${selection.id}` : 'kit-new';

  return (
    <CatalogueBrowser
      noun="kit"
      entries={kits.data}
      isPending={kits.isPending}
      error={kits.error}
      selection={selection}
      onSelect={select}
    >
      {selection && (selection.kind === 'new' || stored) ? (
        <KitEditor
          // A fresh form for each entry; a refetch keeps the edits under way.
          key={editorKey}
          stored={stored}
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
