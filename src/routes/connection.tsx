import { createFileRoute, redirect } from '@tanstack/react-router';

import { sanitizeRedirect } from '@/utils/redirect';
import Routes from '@/utils/routes';

interface ConnectionSearch {
  /** Page to come back to once signed in (a shared build, the plans…). */
  redirect?: string;
}

/**
 * Former sign-in page, kept for the links that point to it: signing in
 * happens on dc-auth now.
 */
export const Route = createFileRoute('/connection')({
  validateSearch: (search: Record<string, unknown>): ConnectionSearch => {
    const target = sanitizeRedirect(search.redirect);
    return target ? { redirect: target } : {};
  },
  beforeLoad: async ({ search }) => {
    const { requireAuthenticatedSession, signIn } =
      await import('@/feature/auth/services/auth.service');

    if (await requireAuthenticatedSession()) {
      throw redirect({ href: search.redirect ?? Routes.home });
    }
    signIn(search.redirect ?? Routes.home);
  },
  component: () => null,
});
