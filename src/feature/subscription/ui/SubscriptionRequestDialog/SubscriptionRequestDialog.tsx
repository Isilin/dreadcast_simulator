import { Dialog } from '@base-ui/react/dialog';

import type { SubscriptionPlan } from '../../model';
import styles from '../SubscriptionPage/SubscriptionPage.module.css';
import {
  SUBSCRIPTION_CREDITS_ADDRESS,
  describePlanDuration,
  formatPrice,
} from '../SubscriptionPageUtils';

import { Modal } from '@/ui';

interface SubscriptionRequestDialogProps {
  /** Plan being requested; null closes the dialog. */
  plan: SubscriptionPlan | null;
  isSubmitting: boolean;
  error: unknown;
  onConfirm: (plan: SubscriptionPlan) => void;
  onClose: () => void;
}

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Impossible d’envoyer la demande.';

/**
 * Says what a subscription request commits to before it is sent: the
 * price, where to pay it, and that an admin activates it afterwards.
 */
export const SubscriptionRequestDialog = ({
  plan,
  isSubmitting,
  error,
  onConfirm,
  onClose,
}: SubscriptionRequestDialogProps) => (
  <Dialog.Root
    open={plan !== null}
    onOpenChange={(open) => {
      if (!open && !isSubmitting) onClose();
    }}
  >
    <Modal>
      <Modal.Header>
        <Modal.Title>
          {plan ? `Demander le plan ${plan.label}` : 'Demande d’abonnement'}
        </Modal.Title>
      </Modal.Header>
      <Modal.Content>
        {plan ? (
          <div className={styles.request}>
            <div className={styles.requestSummary}>
              <p className={styles.requestPrice}>
                {formatPrice(plan.priceCents)}
              </p>
              <p className={styles.requestDuration}>
                {describePlanDuration(plan.durationIngameYears)}
                {plan.durationIngameYears === null
                  ? ''
                  : ', à compter de la demande'}
              </p>
            </div>
            <ol className={styles.steps}>
              <li>
                <strong>Vous envoyez la demande.</strong> Elle reste en attente
                et rien n’est encore dû.
              </li>
              <li>
                <strong>
                  Vous versez {formatPrice(plan.priceCents)} en crédits
                </strong>{' '}
                dans Dreadcast, à l’adresse{' '}
                <code className={styles.inlineAddress}>
                  {SUBSCRIPTION_CREDITS_ADDRESS}
                </code>
                .
              </li>
              <li>
                <strong>Un administrateur vérifie le versement</strong> et
                valide l’abonnement.
              </li>
            </ol>
            <p className={styles.requestHint}>
              Tant qu’elle n’est pas validée, vous pouvez annuler la demande
              depuis cette page.
            </p>
            {error ? (
              <p className={styles.error} role="alert">
                {errorMessage(error)}
              </p>
            ) : null}
          </div>
        ) : null}
      </Modal.Content>
      <Modal.Footer>
        <Dialog.Close
          className={styles.secondaryButton}
          disabled={isSubmitting}
        >
          Annuler
        </Dialog.Close>
        <button
          type="button"
          className={styles.primaryButton}
          disabled={!plan || isSubmitting}
          onClick={() => plan && onConfirm(plan)}
        >
          {isSubmitting ? 'Envoi…' : 'Envoyer la demande'}
        </button>
      </Modal.Footer>
    </Modal>
  </Dialog.Root>
);
