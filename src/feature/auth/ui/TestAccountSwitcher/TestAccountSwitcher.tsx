import { Dialog } from '@base-ui/react/dialog';
import { useEffect, useState } from 'react';

import styles from './TestAccountSwitcher.module.css';

import { useAuthState } from '@/feature/auth/model';
import { Modal } from '@/ui';

interface TestAccount {
  dreadcastId: string;
  name: string;
  role: 'admin' | 'user';
  description: string;
}

const BASE = '/api/auth/test-accounts';

/**
 * The test accounts, when the API has them: on the previews and the local
 * API only (server/platform/test-accounts.ts). Anywhere else the route does
 * not exist, and the switcher stays out of sight.
 */
const fetchTestAccounts = async (): Promise<TestAccount[] | null> => {
  try {
    const response = await fetch(BASE, { credentials: 'same-origin' });
    if (!response.ok) {
      return null;
    }
    const body = (await response.json()) as { accounts?: TestAccount[] };
    return Array.isArray(body.accounts) ? body.accounts : null;
  } catch {
    return null;
  }
};

/**
 * "Test" in the header of the previews: signs in as one of the test
 * accounts, or out, in one click. The page then reloads, so the session,
 * the subscription and every cached query start again.
 */
export const TestAccountSwitcher = () => {
  const { session } = useAuthState();
  const [accounts, setAccounts] = useState<TestAccount[] | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchTestAccounts().then((list) => {
      if (active) {
        setAccounts(list);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (!accounts) {
    return null;
  }

  const currentId = session?.user.dreadcastId ?? null;

  const signInAs = async (dreadcastId: string) => {
    setPending(dreadcastId);
    setError(null);
    const response = await fetch(`${BASE}/${dreadcastId}/session`, {
      method: 'POST',
      credentials: 'same-origin',
    }).catch(() => null);
    if (!response?.ok) {
      const body = (await response?.json().catch(() => null)) as {
        error?: string;
      } | null;
      setError(body?.error ?? 'Connexion impossible.');
      setPending(null);
      return;
    }
    window.location.reload();
  };

  // A test session ends here (no dc-auth); a real one goes through dc-auth.
  const signOut = async () => {
    setPending('guest');
    setError(null);
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
    }).catch(() => null);
    const body = (await response?.json().catch(() => null)) as {
      endSessionUrl?: string;
    } | null;
    if (body?.endSessionUrl && body.endSessionUrl !== '/') {
      window.location.assign(body.endSessionUrl);
      return;
    }
    window.location.reload();
  };

  return (
    <Dialog.Root>
      <Dialog.Trigger className={styles.button} aria-label="Comptes de test">
        Test
      </Dialog.Trigger>
      <Modal size="sm">
        <Modal.Header>
          <Modal.Title>Comptes de test</Modal.Title>
        </Modal.Header>
        <Modal.Content>
          <Modal.Description className={styles.note}>
            Seulement en local et sur les previews : la production n’a pas ces
            comptes.
          </Modal.Description>
          <ul className={styles.list}>
            {accounts.map((account) => (
              <li key={account.dreadcastId}>
                <button
                  type="button"
                  className={styles.account}
                  aria-current={
                    account.dreadcastId === currentId ? 'true' : undefined
                  }
                  disabled={pending !== null}
                  onClick={() => void signInAs(account.dreadcastId)}
                >
                  <span className={styles.name}>
                    {account.name}
                    <span className={styles.id}>{account.dreadcastId}</span>
                  </span>
                  <span className={styles.description}>
                    {pending === account.dreadcastId
                      ? 'Connexion…'
                      : account.description}
                  </span>
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                className={styles.account}
                aria-current={currentId === null ? 'true' : undefined}
                disabled={pending !== null || currentId === null}
                onClick={() => void signOut()}
              >
                <span className={styles.name}>Visiteur</span>
                <span className={styles.description}>
                  {pending === 'guest' ? 'Déconnexion…' : 'Sans compte'}
                </span>
              </button>
            </li>
          </ul>
          {error ? (
            <p className={styles.error} role="alert">
              {error}
            </p>
          ) : null}
        </Modal.Content>
      </Modal>
    </Dialog.Root>
  );
};
