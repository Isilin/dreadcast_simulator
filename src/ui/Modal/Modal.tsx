import { Dialog } from '@base-ui/react/dialog';
import type { PropsWithChildren } from 'react';

import { CloseIcon } from '../Icon';
import styles from './Modal.module.css';

type ModalSize = 'sm' | 'md' | 'lg';

interface ModalProps {
  /**
   * Width for the content: sm for a confirmation, md for a form, lg for a
   * table or a list of builds.
   */
  size?: ModalSize;
}

export const Modal = ({
  size = 'md',
  children,
}: PropsWithChildren<ModalProps>) => {
  return (
    <Dialog.Portal>
      <Dialog.Backdrop className={styles.backdrop} />
      <Dialog.Popup className={styles.popup} data-size={size}>
        {children}
      </Dialog.Popup>
    </Dialog.Portal>
  );
};

interface CloseProps {
  /** "Annuler" next to an action, "Fermer" alone. */
  label?: string;
  disabled?: boolean;
}

/** Text button of the footer, next to the dialog's action. */
Modal.Close = ({ label = 'Annuler', disabled }: CloseProps) => (
  <Dialog.Close className={styles.close} disabled={disabled}>
    {label}
  </Dialog.Close>
);
Modal.Description = Dialog.Description;
Modal.Title = ({ children }: PropsWithChildren) => (
  <Dialog.Title className={styles.title}>{children}</Dialog.Title>
);
/** Title row, with the × that closes every dialog. */
Modal.Header = ({ children }: PropsWithChildren) => {
  return (
    <div className={styles.header}>
      {children}
      <Dialog.Close className={styles.dismiss} aria-label="Fermer">
        <CloseIcon />
      </Dialog.Close>
    </div>
  );
};
/** Only for actions: a dialog without any closes through its ×. */
Modal.Footer = ({ children }: PropsWithChildren) => {
  return <div className={styles.footer}>{children}</div>;
};
Modal.Content = ({ children }: PropsWithChildren) => {
  return <div className={styles.content}>{children}</div>;
};
