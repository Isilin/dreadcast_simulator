import { Dialog } from '@base-ui/react/dialog';
import { Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';

import {
  buildShoppingList,
  formatShoppingList,
} from '../../model/shopping-list.rules';
import styles from './ShoppingListButton.module.css';

import { useItemsState } from '@/feature/item';
import { useKitsState } from '@/feature/kit';
import { useActiveSubscription } from '@/feature/subscription';
import { Modal, Popover, PopoverClose, popoverClasses } from '@/ui';
import { CheckIcon, CopyIcon, ListIcon, LockIcon } from '@/ui/Icon';
import Routes from '@/utils/routes';

interface ShoppingListButtonProps {
  buildName: string;
}

/**
 * The kits of the build as a message to send to a shop in the game.
 * Subscribers only: the others see the button locked, and what it gives.
 */
export const ShoppingListButton = ({ buildName }: ShoppingListButtonProps) => {
  const { isAuthenticated, isSubscriber, isLoading } = useActiveSubscription();

  if (!isSubscriber && !isLoading) {
    return <LockedShoppingListButton isAuthenticated={isAuthenticated} />;
  }

  return (
    <Dialog.Root>
      {/* Neither open nor locked until the subscription is known: a padlock
          would flash at every subscriber. */}
      <Dialog.Trigger className={styles.button} disabled={isLoading}>
        <ListIcon />
        Liste de courses
      </Dialog.Trigger>
      <Modal size="sm">
        <ShoppingListContent buildName={buildName} />
      </Modal>
    </Dialog.Root>
  );
};

const LockedShoppingListButton = ({
  isAuthenticated,
}: {
  isAuthenticated: boolean;
}) => (
  <Popover
    placement="top"
    title="Liste de courses"
    trigger={
      <button
        type="button"
        className={styles.button}
        data-locked
        aria-label="Liste de courses : réservé aux abonnés"
      >
        <LockIcon />
        Liste de courses
      </button>
    }
  >
    <p>
      Tous les kits de votre build, comptés et classés par type, dans un message
      prêt à envoyer à un magasin de Dreadcast.
    </p>
    <p>
      Réservé aux abonnés.
      {isAuthenticated ? null : ' Déjà abonné ? Connectez-vous.'}
    </p>
    <div className={popoverClasses.actions}>
      {isAuthenticated ? (
        <PopoverClose>Fermer</PopoverClose>
      ) : (
        <Link
          to={Routes.connection}
          search={{ redirect: Routes.home }}
          className={popoverClasses.secondary}
        >
          Se connecter
        </Link>
      )}
      <Link to={Routes.subscription} className={popoverClasses.primary}>
        Voir l’abonnement
      </Link>
    </div>
  </Popover>
);

type CopyState = 'idle' | 'copied' | 'refused';

/** Mounted with the dialog: each opening starts from the current build. */
const ShoppingListContent = ({ buildName }: ShoppingListButtonProps) => {
  const groups = buildShoppingList(useItemsState(), useKitsState());
  const [text, setText] = useState(() => formatShoppingList(buildName, groups));
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const textRef = useRef<HTMLTextAreaElement>(null);
  const copyTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const copyList = async () => {
    window.clearTimeout(copyTimer.current);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard missing or refused (permissions, embedded browser): the
      // list is selected, ready to be copied by hand.
      setCopyState('refused');
      textRef.current?.focus();
      textRef.current?.select();
      return;
    }
    setCopyState('copied');
    copyTimer.current = window.setTimeout(() => setCopyState('idle'), 2500);
  };

  const isEmpty = groups.length === 0;

  return (
    <>
      <Modal.Header>
        <Modal.Title>Liste de courses</Modal.Title>
      </Modal.Header>
      <Modal.Content>
        {isEmpty ? (
          <p className={styles.text}>
            Ce build n’a pas encore de kit. Ajoutez-en depuis la ligne « Kits »
            sous un équipement : ils apparaîtront ici.
          </p>
        ) : (
          <div className={styles.message}>
            <label className={styles.text} htmlFor="shopping-list-text">
              Message à envoyer au magasin. Vous pouvez le modifier avant de le
              copier, par exemple pour retirer les kits que vous avez déjà.
            </label>
            <textarea
              ref={textRef}
              id="shopping-list-text"
              className={styles.list}
              value={text}
              spellCheck={false}
              onChange={(event) => {
                setText(event.target.value);
                setCopyState('idle');
              }}
            />
            {copyState === 'refused' ? (
              <p className={styles.error} role="alert">
                Copie automatique impossible : la liste est sélectionnée,
                copiez-la à la main.
              </p>
            ) : null}
          </div>
        )}
      </Modal.Content>
      {isEmpty ? null : (
        <Modal.Footer>
          <Modal.Close label="Fermer" />
          <button
            type="button"
            className={styles.copy}
            disabled={text.trim() === ''}
            onClick={() => void copyList()}
          >
            {copyState === 'copied' ? <CheckIcon /> : <CopyIcon />}
            {copyState === 'copied' ? 'Liste copiée' : 'Copier la liste'}
          </button>
          <p className="visuallyHidden" aria-live="polite">
            {copyState === 'copied' ? 'Liste de courses copiée.' : ''}
          </p>
        </Modal.Footer>
      )}
    </>
  );
};
