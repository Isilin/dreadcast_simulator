import {
  signIn as dcAuthSignIn,
  signOut as dcAuthSignOut,
} from '@isilin/dc-auth-client/browser';

import { useAuthStore } from '../model';

import { sanitizeRedirect } from '@/utils/redirect';

/**
 * Opens dc-auth's sign-in page (shared by the Dreadcast tools), then comes
 * back to `returnTo`: a path of this site only, the current page otherwise.
 */
export const signIn = (returnTo?: string) => {
  dcAuthSignIn(
    sanitizeRedirect(returnTo) ??
      window.location.pathname + window.location.search,
  );
};

/**
 * Ends the session here, then on dc-auth (the other Dreadcast tools sign out
 * too), and lands on the home page.
 */
export const signOut = async () => {
  useAuthStore.getState().setSession(null);
  await dcAuthSignOut();
};
