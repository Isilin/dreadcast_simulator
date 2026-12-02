import { Link } from '@tanstack/react-router';
import { useState } from 'react';

import type { MyPublication } from '../../model';
import { useMyPublications } from '../../services';
import { PublishBuildDialog } from '../PublishBuildDialog';
import styles from './PublishBuildButton.module.css';

import type { useBuildPersistence } from '@/feature/persistence';
import { useActiveSubscription } from '@/feature/subscription';
import {
  EyeIcon,
  LockIcon,
  RefreshIcon,
  SnowflakeIcon,
  UploadIcon,
} from '@/ui/Icon';
import Routes from '@/utils/routes';

interface PublishBuildButtonProps {
  persistence: ReturnType<typeof useBuildPersistence>;
  /** Items and kits used without their prerequisites, by name. */
  unmetPrerequisites?: string[];
}

/**
 * Workbench entry point of the Communauté for the active build slot:
 * publish, update, frozen publication or subscription upsell.
 */
export const PublishBuildButton = ({
  persistence,
  unmetPrerequisites = [],
}: PublishBuildButtonProps) => {
  // The target publication is captured when the dialog opens: publishing
  // refetches "my publications" and must not switch the dialog to "update".
  const [dialog, setDialog] = useState<{
    publication: MyPublication | undefined;
  } | null>(null);
  const { isSubscriber, isLoading } = useActiveSubscription();
  const isRemote = persistence.storageMode === 'remote';
  const { data: publications } = useMyPublications({ enabled: isRemote });

  if (!isRemote || isLoading) {
    return null;
  }

  const publication = publications?.find(
    (entry) => entry.sourceSlot === persistence.active,
  );

  // Labelled, not icon-only: publishing is how the Communauté fills up,
  // it should not hide next to the bin as an upload glyph.
  const viewLink = publication ? (
    <Link
      to={Routes.communityById}
      params={{ id: publication.id }}
      className={styles.action}
      aria-label="Voir la publication"
    >
      <EyeIcon />
      <span>Voir</span>
    </Link>
  ) : null;

  if (publication?.frozen) {
    return (
      <div className={styles.container}>
        <span
          className={styles.action}
          data-variant="warning"
          title="Abonnement expiré : la publication reste visible mais ne se met plus à jour"
        >
          <SnowflakeIcon />
          <span>Publication figée</span>
        </span>
        {viewLink}
      </div>
    );
  }

  if (!isSubscriber && !publication) {
    return (
      <div className={styles.container}>
        <Link
          to={Routes.subscription}
          className={styles.action}
          data-variant="muted"
          aria-label="Publier dans la Communauté : réservé aux abonnés"
          title="Réservé aux abonnés"
        >
          <LockIcon />
          <span>Publier</span>
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <button
        type="button"
        className={styles.action}
        data-variant="primary"
        aria-label={
          publication
            ? 'Mettre à jour la publication'
            : 'Publier dans la Communauté'
        }
        onClick={() => setDialog({ publication })}
      >
        {publication ? <RefreshIcon /> : <UploadIcon />}
        <span>{publication ? 'Mettre à jour' : 'Publier'}</span>
      </button>
      {viewLink}
      <PublishBuildDialog
        persistence={persistence}
        publication={dialog?.publication}
        unmetPrerequisites={unmetPrerequisites}
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
      />
    </div>
  );
};
