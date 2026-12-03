import { useEffect, useRef, useState, type ReactNode } from 'react';

import styles from './UndoToast.module.css';

/** Long enough to read and reach the button, short enough not to linger. */
const TOAST_DELAY_MS = 8000;

interface ToastProps {
  /** What just happened, e.g. « Retiré : Bandana Bleu. ». */
  message: string;
  /** The button: an undo, a link to go further, or a plain "OK". */
  actionLabel: string;
  onAction: () => void;
  onDismiss: () => void;
  /** Extra content of the button (a shortcut hint). */
  actionHint?: ReactNode;
  actionShortcuts?: string;
}

/**
 * A short status at the bottom of the page that leaves by itself. The
 * countdown waits while the pointer or the focus is on it. Give it a new key
 * for each message: the countdown starts over.
 */
export const Toast = ({
  message,
  actionLabel,
  onAction,
  onDismiss,
  actionHint,
  actionShortcuts,
}: ToastProps) => {
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const remaining = useRef(TOAST_DELAY_MS);
  const toast = useRef<HTMLOutputElement>(null);

  // Pointer and focus on the toast hold the countdown.
  useEffect(() => {
    const element = toast.current;
    if (!element) return undefined;
    const enter = () => setIsHovered(true);
    const leave = () => setIsHovered(false);
    const focusIn = () => setHasFocus(true);
    const focusOut = (event: FocusEvent) => {
      if (!element.contains(event.relatedTarget as Node | null))
        setHasFocus(false);
    };
    element.addEventListener('pointerenter', enter);
    element.addEventListener('pointerleave', leave);
    element.addEventListener('focusin', focusIn);
    element.addEventListener('focusout', focusOut);
    return () => {
      element.removeEventListener('pointerenter', enter);
      element.removeEventListener('pointerleave', leave);
      element.removeEventListener('focusin', focusIn);
      element.removeEventListener('focusout', focusOut);
    };
  }, []);

  const isPaused = isHovered || hasFocus;

  useEffect(() => {
    if (isPaused) return undefined;
    const startedAt = Date.now();
    const timer = window.setTimeout(onDismiss, remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(
        0,
        remaining.current - (Date.now() - startedAt),
      );
    };
  }, [isPaused, onDismiss]);

  return (
    // <output> is a status region: the message is read out as it comes.
    <output ref={toast} className={styles.toast}>
      <span className={styles.message}>{message}</span>
      <button
        type="button"
        className={styles.undo}
        onClick={onAction}
        aria-keyshortcuts={actionShortcuts}
      >
        {actionLabel}
        {actionHint}
      </button>
    </output>
  );
};

interface UndoToastProps {
  /** What was just done, e.g. « Retiré : Bandana Bleu. ». */
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
}

/** Ctrl+Z belongs to the field being typed in, not to the build. */
const isTextEntry = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/**
 * An edit made at once, with a few seconds to take it back: undo instead
 * of a confirmation for edits that are cheap to restore. Ctrl+Z (Cmd+Z)
 * undoes from anywhere on the page while it shows.
 */
export const UndoToast = ({ message, onUndo, onDismiss }: UndoToastProps) => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() !== 'z' ||
        !(event.ctrlKey || event.metaKey) ||
        event.shiftKey ||
        event.altKey ||
        isTextEntry(event.target)
      )
        return;
      event.preventDefault();
      onUndo();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onUndo]);

  return (
    <Toast
      message={message}
      actionLabel="Annuler"
      onAction={onUndo}
      onDismiss={onDismiss}
      actionShortcuts="Control+Z Meta+Z"
      actionHint={
        <kbd className={styles.shortcut} aria-hidden="true">
          Ctrl+Z
        </kbd>
      }
    />
  );
};
