import { Popover as BasePopover } from '@base-ui/react/popover';
import { useState, type ReactElement, type ReactNode } from 'react';

import styles from './Popover.module.css';

interface PopoverProps {
  /** The control that opens it: a real button, rendered as given. */
  trigger: ReactElement<Record<string, unknown>>;
  /** Named heading of the popup, read first by screen readers. */
  title?: ReactNode;
  children: ReactNode;
  placement?: 'top' | 'bottom' | 'left' | 'right';
  /** Also opens on hover (desktop); a tap or a click always opens it. */
  openOnHover?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  popupClassName?: string;
}

/**
 * A small panel opened by a click or a tap, unlike Popin's tooltip which a
 * touch screen never shows. For content worth reading on a phone, or for a
 * choice to make before leaving the page.
 */
export const Popover = ({
  trigger,
  title,
  children,
  placement,
  openOnHover = false,
  open,
  onOpenChange,
  popupClassName,
}: PopoverProps) => {
  // Opened by hover, a click used to toggle it shut under the pointer: the
  // click pins it open instead, and leaving no longer closes it.
  const [hoverOpen, setHoverOpen] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const isHoverManaged = openOnHover && open === undefined;

  const changeOpen = (
    next: boolean,
    details: BasePopover.Root.ChangeEventDetails,
  ) => {
    if (isHoverManaged) {
      if (details.reason === 'trigger-press') {
        if (!next && !isPinned) {
          setIsPinned(true);
          return;
        }
        setIsPinned(next);
      } else if (!next && isPinned && details.reason === 'trigger-hover') {
        return;
      } else if (!next) {
        setIsPinned(false);
      }
      setHoverOpen(next);
    }
    onOpenChange?.(next);
  };

  return (
    <BasePopover.Root
      open={isHoverManaged ? hoverOpen : open}
      onOpenChange={changeOpen}
    >
      <BasePopover.Trigger
        render={trigger}
        openOnHover={openOnHover}
        delay={openOnHover ? 200 : undefined}
      />
      <BasePopover.Portal>
        <BasePopover.Positioner
          className={styles.positioner}
          sideOffset={8}
          side={placement}
          collisionPadding={8}
        >
          <BasePopover.Popup
            className={
              popupClassName
                ? `${styles.popup} ${popupClassName}`
                : styles.popup
            }
          >
            {title ? (
              <BasePopover.Title className={styles.title}>
                {title}
              </BasePopover.Title>
            ) : null}
            {children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
};

/** Closes the popover it sits in: for a "Annuler" or a "Plus tard". */
export const PopoverClose = ({
  children = 'Annuler',
}: {
  children?: ReactNode;
}) => (
  <BasePopover.Close className={styles.secondary}>{children}</BasePopover.Close>
);

/** Classes of the popup's action row and of its main action. */
export const popoverClasses = {
  actions: styles.actions,
  primary: styles.primary,
  secondary: styles.secondary,
};
