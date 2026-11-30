import { createFileRoute } from '@tanstack/react-router';

import { SubscriptionPage } from '@/feature/subscription';
import { useDocumentTitle } from '@/utils/document-title';

export const Route = createFileRoute('/subscription')({
  component: RouteComponent,
});

function RouteComponent() {
  useDocumentTitle('Abonnement');
  return <SubscriptionPage />;
}
