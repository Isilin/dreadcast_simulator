import { useNavigate, useRouterState } from '@tanstack/react-router';
import {
  type PropsWithChildren,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';

import styles from './AuthAccessButton.module.css';

import { useAuthState } from '@/feature/auth/model';
import Routes from '@/utils/routes';

interface AuthMenuItemProps extends PropsWithChildren {
  onClick: () => void;
}

/**
 * Menu entry styled like the account menu, for items injected by other
 * features through AuthAccessButton's renderExtraMenuItems.
 */
export const AuthMenuItem = ({ onClick, children }: AuthMenuItemProps) => (
  <button
    type="button"
    className={styles.menuItem}
    role="menuitem"
    onClick={onClick}
  >
    {children}
  </button>
);

interface AuthAccessButtonProps {
  /** Extra entries of the account menu; closeMenu closes it. */
  renderExtraMenuItems?: (closeMenu: () => void) => ReactNode;
}

export const AuthAccessButton = ({
  renderExtraMenuItems,
}: AuthAccessButtonProps = {}) => {
  const navigate = useNavigate();
  const isConnexionPage = useRouterState({
    select: (state) => state.location.pathname === Routes.connection,
  });
  // Back to this page once signed in (a shared build, the plans…).
  const currentHref = useRouterState({
    select: (state) => state.location.href,
  });
  const { session } = useAuthState();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isAuthenticated = Boolean(session?.user);

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        event.target instanceof Node &&
        !menuRef.current.contains(event.target)
      ) {
        setIsMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isMenuOpen]);

  const handleClick = async () => {
    if (!isAuthenticated) {
      await (isConnexionPage
        ? navigate({ to: Routes.home })
        : navigate({
            to: Routes.connection,
            search: { redirect: currentHref },
          }));
      return;
    }

    setIsSubmitting(true);
    const { signOut } = await import('../../services/auth.service');
    await signOut();
    setIsSubmitting(false);
    setIsMenuOpen(false);
  };

  const handleOpenSubscription = async () => {
    setIsMenuOpen(false);
    await navigate({ to: Routes.subscription });
  };

  if (!isAuthenticated) {
    return (
      <div className={styles.menuRoot}>
        <button
          type="button"
          className={styles.button}
          onClick={() => void handleClick()}
          disabled={isSubmitting}
        >
          {isConnexionPage ? 'Retour' : 'Connexion'}
        </button>
      </div>
    );
  }

  return (
    <div ref={menuRef} className={styles.menuRoot}>
      <button
        type="button"
        className={styles.button}
        onClick={() => setIsMenuOpen((previous) => !previous)}
        aria-haspopup="menu"
        aria-expanded={isMenuOpen}
      >
        Compte
      </button>

      {isMenuOpen ? (
        <div className={styles.menu} role="menu" aria-label="Menu utilisateur">
          {renderExtraMenuItems?.(() => setIsMenuOpen(false))}
          <button
            type="button"
            className={styles.menuItem}
            role="menuitem"
            onClick={() => void handleOpenSubscription()}
          >
            Abonnement
          </button>
          <button
            type="button"
            className={styles.menuItem}
            role="menuitem"
            onClick={() => void handleClick()}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Déconnexion...' : 'Déconnexion'}
          </button>
        </div>
      ) : null}
    </div>
  );
};
