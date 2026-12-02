import { useState, type FormEvent } from 'react';

import type { CommunityReview } from '../../model';
import { useDeleteReview, useSaveReview } from '../../services';
import { StarRatingInput } from '../StarRating';
import styles from './ReviewForm.module.css';

interface ReviewFormProps {
  publicationId: string;
  myReview: CommunityReview | null;
}

export const ReviewForm = ({ publicationId, myReview }: ReviewFormProps) => {
  const [stars, setStars] = useState(myReview?.stars ?? 0);
  const [validationError, setValidationError] = useState<string | null>(null);
  const saveReview = useSaveReview(publicationId);
  const deleteReview = useDeleteReview(publicationId);
  const isBusy = saveReview.isPending || deleteReview.isPending;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (stars < 1) {
      setValidationError('Choisissez une note de 1 à 5 étoiles.');
      return;
    }

    setValidationError(null);
    saveReview.mutate({ stars });
  };

  const handleDelete = () => {
    deleteReview.mutate(undefined, {
      onSuccess: () => {
        setStars(0);
      },
    });
  };

  const error =
    validationError ??
    (saveReview.isError ? saveReview.error.message : null) ??
    (deleteReview.isError ? deleteReview.error.message : null);

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <p className={styles.title}>
        {myReview ? 'Votre note' : 'Noter ce build'}
      </p>
      <StarRatingInput
        value={stars}
        onChange={(value) => {
          setStars(value);
          setValidationError(null);
        }}
        disabled={isBusy}
      />
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
      {saveReview.isSuccess && !isBusy ? (
        <p className={styles.success} role="status">
          Note enregistrée.
        </p>
      ) : null}
      <div className={styles.actions}>
        <button type="submit" className={styles.submit} disabled={isBusy}>
          {saveReview.isPending
            ? 'Enregistrement…'
            : myReview
              ? 'Modifier ma note'
              : 'Publier ma note'}
        </button>
        {myReview ? (
          <button
            type="button"
            className={styles.delete}
            onClick={handleDelete}
            disabled={isBusy}
          >
            Supprimer
          </button>
        ) : null}
      </div>
    </form>
  );
};
