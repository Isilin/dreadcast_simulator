import { useLayoutEffect, useRef, type Ref } from 'react';

import { GithubIcon } from '../Icon';
import { UiImage } from '../UiImage';
import styles from './AppFooter.module.css';

import kesslerLogo from '@/assets/kessler.webp';
import kofiLogo from '@/assets/kofi.webp';
import nomuraLogo from '@/assets/nomura.webp';
import vertigoLogo from '@/assets/vertigo.webp';

const LOGO_HEIGHT = 32;

interface Partner {
  label: string;
  href: string;
  logo: string;
  width: number;
  invertOnDark?: boolean;
}

const PARTNERS: Partner[] = [
  {
    label: 'Kessler Industries',
    href: 'https://www.dreadcast.net/Forum/2-157189-k24---essler-industries?1',
    logo: kesslerLogo,
    width: 116,
  },
  {
    label: 'Vertigo',
    href: 'https://www.dreadcast.net/Forum/2-155085--le-vertigo-?1',
    logo: vertigoLogo,
    width: 58,
  },
  {
    label: 'Nomura Incorporated',
    href: 'https://www.dreadcast.net/Forum/2-157189-k24---essler-industries?1',
    logo: nomuraLogo,
    width: 47,
    // A dark mark drawn for a white page: inverted on the dark theme, or it
    // disappears into the footer.
    invertOnDark: true,
  },
];

interface AppFooterProps {
  /** Receives the centre area, filled by pages through AppFooterPortal. */
  slotRef?: Ref<HTMLDivElement>;
}

const PartnerLinks = ({ className }: { className: string }) => (
  <nav className={className} aria-label="Partenaires">
    {PARTNERS.map(({ label, href, logo, width, invertOnDark }) => (
      <a
        key={label}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        className={
          invertOnDark ? `${styles.link} ${styles.invertOnDark}` : styles.link
        }
      >
        <UiImage
          src={logo}
          alt=""
          decorative
          width={width}
          height={LOGO_HEIGHT}
          fit="contain"
        />
      </a>
    ))}
  </nav>
);

const ProjectLinks = ({ className }: { className: string }) => (
  <nav className={className} aria-label="Projet">
    <a
      href="https://github.com/Isilin/dreadcast_simulator"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Code source sur GitHub"
      className={styles.link}
    >
      <GithubIcon width={28} height={28} />
    </a>
    <a
      href="https://ko-fi.com/isilin"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Soutenir sur Ko-fi"
      className={styles.link}
    >
      <UiImage
        src={kofiLogo}
        alt=""
        decorative
        width={40}
        height={LOGO_HEIGHT}
        fit="contain"
      />
    </a>
  </nav>
);

/**
 * What floats above the footer (the undo toast) reads its height from
 * `--app-footer-height`: on a phone it grows with the views and build tabs.
 */
const useFooterHeightVariable = () => {
  const footerRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const footer = footerRef.current;
    if (!footer) return undefined;
    const root = document.documentElement;
    const publish = () =>
      root.style.setProperty(
        '--app-footer-height',
        `${footer.getBoundingClientRect().height}px`,
      );
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(footer);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--app-footer-height');
    };
  }, []);

  return footerRef;
};

export const AppFooter = ({ slotRef }: AppFooterProps) => {
  const footerRef = useFooterHeightVariable();

  return (
    <footer ref={footerRef} className={styles.footer}>
      <PartnerLinks className={styles.group} />
      <div ref={slotRef} className={styles.slot} />
      <ProjectLinks className={`${styles.group} ${styles.end}`} />
    </footer>
  );
};

/**
 * Phones: the footer stays on screen for the build tabs, so the partner and
 * project links move to the end of the page, still there, out of the way.
 * Hidden on wider screens, where the footer shows them.
 */
export const AppCredits = () => (
  <div className={styles.credits}>
    <PartnerLinks className={styles.group} />
    <ProjectLinks className={styles.group} />
  </div>
);
