import { Dialog } from '@base-ui/react/dialog';
import { useMemo, useState, type ReactNode } from 'react';

import {
  filterCatalogue,
  ITEM_TYPE_LABELS,
} from '../../model/catalogue-form.rules';
import base from '../AdminSubscriptionsPage/AdminSubscriptionsPage.module.css';
import styles from './AdminCataloguePage.module.css';

import { ItemTypeValues, type ItemType } from '@/feature/item';
import { Modal, Spinner } from '@/ui';

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Erreur inattendue.';

interface Entry {
  id: string;
  name: string;
  type: ItemType;
}

/** The entry being edited: a stored one (by id) or a new one. */
export type Selection = { kind: 'stored'; id: string } | { kind: 'new' };

interface CatalogueBrowserProps<E extends Entry> {
  /** "équipement", "kit": the words of the list and its buttons. */
  noun: string;
  entries: ReadonlyArray<E> | undefined;
  isPending: boolean;
  error: unknown;
  selection: Selection | null;
  onSelect: (selection: Selection) => void;
  /** The editor of the selection. */
  children: ReactNode;
}

/** A searchable list of the entries, beside the editor of the one picked. */
export const CatalogueBrowser = <E extends Entry>({
  noun,
  entries,
  isPending,
  error,
  selection,
  onSelect,
  children,
}: CatalogueBrowserProps<E>) => {
  const [query, setQuery] = useState('');
  const [type, setType] = useState<ItemType | 'all'>('all');
  const shown = useMemo(
    () => filterCatalogue(entries ?? [], query, type),
    [entries, query, type],
  );

  return (
    <div className={styles.browser}>
      <section className={`${base.panel} ${styles.list}`} aria-label={`Liste`}>
        <div className={styles.listTools}>
          <input
            className={base.input}
            type="search"
            placeholder="Nom ou id"
            aria-label={`Chercher un ${noun}`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select
            className={base.input}
            aria-label="Type"
            value={type}
            onChange={(event) =>
              setType(event.target.value as ItemType | 'all')
            }
          >
            <option value="all">Tous les types</option>
            {ItemTypeValues.map((value) => (
              <option key={value} value={value}>
                {ITEM_TYPE_LABELS[value]}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={base.primary}
            onClick={() => onSelect({ kind: 'new' })}
          >
            Nouveau {noun}
          </button>
        </div>
        {isPending ? <Spinner /> : null}
        {error ? (
          <p className={base.error} role="alert">
            {errorMessage(error)}
          </p>
        ) : null}
        {entries ? (
          <p className={base.hint}>
            {shown.length} sur {entries.length}
          </p>
        ) : null}
        <ul className={styles.entries}>
          {shown.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                className={styles.entry}
                aria-current={
                  selection?.kind === 'stored' && selection.id === entry.id
                    ? 'true'
                    : undefined
                }
                onClick={() => onSelect({ kind: 'stored', id: entry.id })}
              >
                <span className={styles.entryName}>{entry.name}</span>
                <span className={styles.entryMeta}>
                  {ITEM_TYPE_LABELS[entry.type]} · #{entry.id}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <div className={styles.editorSlot}>
        {children ?? (
          <p className={`${base.panel} ${base.hint}`}>
            Choisissez un {noun} dans la liste, ou créez-en un.
          </p>
        )}
      </div>
    </div>
  );
};

/** Confirmation of a deletion. */
export const DeleteDialog = ({
  open,
  title,
  description,
  isPending,
  error,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  isPending: boolean;
  error: unknown;
  onCancel: () => void;
  onConfirm: () => void;
}) => (
  <Dialog.Root
    open={open}
    onOpenChange={(next) => {
      if (!next) onCancel();
    }}
  >
    <Modal size="sm">
      <Modal.Header>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>
      <Modal.Content>
        <div className={base.dialogBody}>
          <p>{description}</p>
          {error ? (
            <p className={base.error} role="alert">
              {errorMessage(error)}
            </p>
          ) : null}
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Modal.Close />
        <button
          type="button"
          className={base.dangerSolid}
          onClick={onConfirm}
          disabled={isPending}
        >
          {isPending ? 'Suppression…' : 'Supprimer'}
        </button>
      </Modal.Footer>
    </Modal>
  </Dialog.Root>
);
