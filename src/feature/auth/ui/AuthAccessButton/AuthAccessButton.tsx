import { useNavigate, useRouterState } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';

import styles from './AuthAccessButton.module.css';

import { useAuthState } from '@/feature/auth/model';
import { formatPlayer } from '@/utils/player';
import Routes from '@/utils/routes';

/** dc-auth's page of the account (password), shared by the Dreadcast tools. */
const DC_AUTH_ACCOUNT_URL = 'https://dc-auth.isilinbn.fr/compte';

export const AuthAccessButton = () => {
  const navigate = useNavigate();
  // Back to this page once signed in (a shared build, the plans…).
  const currentHref = useRouterState({
    select: (state) => state.location.href,
  });
  // The account's own pages light the button up: they are in its menu.
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const isAccountPage =
    pathname.startsWith(Routes.subscription) ||
    pathname.startsWith(Routes.admin);
  const { session } = useAuthState();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const user = session?.user;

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

  const handleSignIn = async () => {
    setIsSubmitting(true);
    const { signIn } = await import('../../services/auth.service');
    signIn(currentHref);
  };

  const handleSignOut = async () => {
    setIsSubmitting(true);
    const { signOut } = await import('../../services/auth.service');
    await signOut();
  };

  const openPage = async (
    to: typeof Routes.subscription | typeof Routes.admin,
  ) => {
    setIsMenuOpen(false);
    await navigate({ to });
  };

  if (!user) {
    return (
      <div className={styles.menuRoot}>
        <button
          type="button"
          className={styles.button}
          onClick={() => void handleSignIn()}
          disabled={isSubmitting}
        >
          Connexion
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
        aria-label={`Compte de ${user.name}`}
        data-active={isAccountPage || undefined}
      >
        {/* Who is signed in, in sight: the name, cut when too long. */}
        <span className={styles.accountName}>{user.name}</span>
      </button>

      {isMenuOpen ? (
        <div className={styles.menu} role="menu" aria-label="Menu utilisateur">
          <p className={styles.identity}>{formatPlayer(user)}</p>
          <button
            type="button"
            className={styles.menuItem}
            role="menuitem"
            aria-current={
              pathname.startsWith(Routes.subscription) ? 'page' : undefined
            }
            onClick={() => void openPage(Routes.subscription)}
          >
            Abonnement
          </button>
          {user.role === 'admin' ? (
            <button
              type="button"
              className={styles.menuItem}
              role="menuitem"
              aria-current={
                pathname.startsWith(Routes.admin) ? 'page' : undefined
              }
              onClick={() => void openPage(Routes.admin)}
            >
              Administration
            </button>
          ) : null}
          <a
            className={styles.menuItem}
            role="menuitem"
            href={DC_AUTH_ACCOUNT_URL}
            target="_blank"
            rel="noreferrer"
          >
            Mot de passe
          </a>
          <button
            type="button"
            className={styles.menuItem}
            role="menuitem"
            onClick={() => void handleSignOut()}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Déconnexion...' : 'Déconnexion'}
          </button>
        </div>
      ) : null}
    </div>
  );
};
