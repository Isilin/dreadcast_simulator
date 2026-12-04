import { Link, type LinkProps } from '@tanstack/react-router';
import { useState, type PropsWithChildren, type ReactNode } from 'react';

import { AppCredits, AppFooter } from '../AppFooter';
import { AppFooterSlotContext } from './AppFooterSlot';
import styles from './AppShell.module.css';

export interface AppShellNavLink {
  to: NonNullable<LinkProps['to']>;
  label: string;
  /** Only active on the exact path (e.g. "/"). */
  exact?: boolean;
}

interface AppShellProps extends PropsWithChildren {
  actions: ReactNode;
  nav?: AppShellNavLink[];
}

export const AppShell = ({ actions, nav, children }: AppShellProps) => {
  const [footerSlot, setFooterSlot] = useState<HTMLElement | null>(null);

  return (
    <AppFooterSlotContext.Provider value={footerSlot}>
      <div className={styles.shell}>
        <a href="#contenu" className={styles.skipLink}>
          Aller au contenu
        </a>
        <header className={styles.header}>
          <Link
            to="/"
            className={styles.brand}
            aria-label="Dreadcast Simulator"
          >
            <span className={styles.brandMark}>DS</span>
            <span className={styles.brandText}>
              <strong>Dreadcast</strong>
              <span>Atelier de build</span>
            </span>
          </Link>
          {nav && nav.length > 0 ? (
            <nav className={styles.nav} aria-label="Navigation principale">
              {nav.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  className={styles.navLink}
                  activeProps={{ className: styles.navLinkActive }}
                  activeOptions={{ exact: link.exact ?? false }}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          ) : (
            <div className={styles.status} aria-label="Espace de simulation">
              Simulateur
            </div>
          )}
          <div className={styles.actions}>{actions}</div>
        </header>
        {/* The only main landmark: pages render sections inside it. */}
        <main id="contenu" className={styles.content} tabIndex={-1}>
          {children}
          <AppCredits />
        </main>
        <AppFooter slotRef={setFooterSlot} />
      </div>
    </AppFooterSlotContext.Provider>
  );
};
