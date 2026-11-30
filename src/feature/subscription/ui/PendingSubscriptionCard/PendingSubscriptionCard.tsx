import { useEffect, useId, useRef, useState } from 'react';

import type { SubscriptionRecord } from '../../model';
import { useCancelSubscription } from '../../services';
import styles from '../SubscriptionPage/SubscriptionPage.module.css';
import {
  SUBSCRIPTION_CREDITS_ADDRESS,
  formatDate,
  formatPrice,
} from '../SubscriptionPageUtils';

interface PendingSubscriptionCardProps {
  subscription: SubscriptionRecord;
}

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Impossible d’annuler la demande.';

/**
 * A request waiting for an admin: what to pay, where, and a way to withdraw
 * it. Stays on the page until the request is validated or withdrawn.
 */
export const PendingSubscriptionCard = ({
  subscription,
}: PendingSubscriptionCardProps) => {
  const titleId = useId();
  const addressRef = useRef<HTMLElement>(null);
  const copyTimer = useRef<number | undefined>(undefined);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>(
    'idle',
  );
  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false);
  const cancelMutation = useCancelSubscription();

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(SUBSCRIPTION_CREDITS_ADDRESS);
      setCopyState('copied');
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopyState('idle'), 2500);
    } catch {
      // Clipboard missing or refused: select the address to copy it by hand.
      const address = addressRef.current;
      if (address) {
        window.getSelection()?.selectAllChildren(address);
      }
      setCopyState('manual');
    }
  };

  return (
    <section className={styles.pending} aria-labelledby={titleId}>
      <div className={styles.pendingHeader}>
        <h2 id={titleId} className={styles.pendingTitle}>
          Demande en attente · {subscription.planName}
        </h2>
        <p className={styles.pendingMeta}>
          Demandée le {formatDate(subscription.createdAt)}. Un administrateur
          activera l’abonnement après vérification du versement.
        </p>
      </div>

      <div className={styles.payment}>
        <p className={styles.paymentLine}>
          À verser : <strong>{formatPrice(subscription.priceCents)}</strong> en
          crédits, à l’adresse
        </p>
        <div className={styles.addressRow}>
          <code ref={addressRef} className={styles.address}>
            {SUBSCRIPTION_CREDITS_ADDRESS}
          </code>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => void copyAddress()}
          >
            {copyState === 'copied' ? 'Adresse copiée' : 'Copier l’adresse'}
          </button>
        </div>
        <p className="visuallyHidden" aria-live="polite">
          {copyState === 'copied' ? 'Adresse copiée.' : ''}
        </p>
        {copyState === 'manual' ? (
          <p className={styles.requestHint}>
            Copie automatique impossible : l’adresse est sélectionnée, copiez-la
            avec Ctrl+C.
          </p>
        ) : null}
      </div>

      <div className={styles.pendingActions}>
        {isConfirmingCancel ? (
          <>
            <span className={styles.confirmQuestion}>
              Annuler cette demande ?
            </span>
            <button
              type="button"
              className={styles.dangerButton}
              disabled={cancelMutation.isPending}
              onClick={() => cancelMutation.mutate(subscription.id)}
            >
              {cancelMutation.isPending ? 'Annulation…' : 'Oui, l’annuler'}
            </button>
            <button
              type="button"
              className={styles.secondaryButton}
              disabled={cancelMutation.isPending}
              onClick={() => setIsConfirmingCancel(false)}
            >
              La garder
            </button>
          </>
        ) : (
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => {
              cancelMutation.reset();
              setIsConfirmingCancel(true);
            }}
          >
            Annuler la demande
          </button>
        )}
      </div>
      {cancelMutation.isError ? (
        <p className={styles.error} role="alert">
          {errorMessage(cancelMutation.error)}
        </p>
      ) : null}
    </section>
  );
};
