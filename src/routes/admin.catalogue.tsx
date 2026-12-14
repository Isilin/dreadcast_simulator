import { createFileRoute, redirect } from '@tanstack/react-router';

import { AdminCataloguePage } from '@/feature/admin';
import { useDocumentTitle } from '@/utils/document-title';
import Routes from '@/utils/routes';

/** Admins edit the game catalogue: items, kits and race values. */
export const Route = createFileRoute('/admin/catalogue')({
  beforeLoad: async ({ location }) => {
    const { getCurrentSession, signIn } =
      await import('@/feature/auth/services/auth.service');
    const session = await getCurrentSession();

    if (!session) {
      signIn(location.href);
      return;
    }
    if (session.user.role !== 'admin') {
      throw redirect({ to: Routes.home });
    }
  },
  component: RouteComponent,
});

function RouteComponent() {
  useDocumentTitle('Administration du catalogue');
  return <AdminCataloguePage />;
}
