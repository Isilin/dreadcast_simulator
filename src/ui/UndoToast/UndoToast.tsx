import { useEffect } from 'react';

import styles from './UndoToast.module.css';

/** Long enough to read and reach the button, short enough not to linger. */
const UNDO_DELAY_MS = 8000;

interface UndoToastProps {
  /** What was just done, e.g. « Bandana Bleu retiré de Tête ». */
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
}

/**
 * A removal made at once, with a few seconds to take it back: undo instead
 * of a confirmation for edits that are cheap to restore.
 */
export const UndoToast = ({ message, onUndo, onDismiss }: UndoToastProps) => {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, UNDO_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);

  return (
    // <output> is a status region: the removal is read out as it happens.
    <output className={styles.toast}>
      <span className={styles.message}>{message}</span>
      <button type="button" className={styles.undo} onClick={onUndo}>
        Annuler
      </button>
    </output>
  );
};
