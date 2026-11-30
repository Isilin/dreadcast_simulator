import { createFileRoute, redirect } from '@tanstack/react-router';

import { LoginForm } from '@/feature/auth';
import { useDocumentTitle } from '@/utils/document-title';
import { sanitizeRedirect } from '@/utils/redirect';
import Routes from '@/utils/routes';

interface ConnectionSearch {
  /** Page to come back to once signed in (a shared build, the plans…). */
  redirect?: string;
}

export const Route = createFileRoute('/connection')({
  validateSearch: (search: Record<string, unknown>): ConnectionSearch => {
    const target = sanitizeRedirect(search.redirect);
    return target ? { redirect: target } : {};
  },
  beforeLoad: async ({ search }) => {
    const { requireAuthenticatedSession } =
      await import('@/feature/auth/services/auth.service');
    const isAuthenticated = await requireAuthenticatedSession();

    if (isAuthenticated) {
      throw redirect({ href: search.redirect ?? Routes.home });
    }
  },
  component: ConnectionPage,
});

function ConnectionPage() {
  useDocumentTitle('Connexion');
  const { redirect: redirectTo } = Route.useSearch();
  return <LoginForm redirectTo={redirectTo} />;
}
