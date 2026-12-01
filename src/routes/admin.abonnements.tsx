import { createFileRoute, redirect } from '@tanstack/react-router';

import { AdminSubscriptionsPage } from '@/feature/admin';
import { useDocumentTitle } from '@/utils/document-title';
import Routes from '@/utils/routes';

/** Admins grant the subscriptions bought on the shop. */
export const Route = createFileRoute('/admin/abonnements')({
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
  useDocumentTitle('Administration des abonnements');
  return <AdminSubscriptionsPage />;
}
