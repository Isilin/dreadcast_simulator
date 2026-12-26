import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import { lazy, StrictMode, Suspense } from 'react';
import ReactDOM from 'react-dom/client';

import '@/styles/helpers.css';
import './index.css';
import {
  signalAppLoaded,
  signalAppReady,
  whenBootScreenGone,
} from './boot/app-ready';
import { routeTree } from './routeTree.gen';
import { ErrorBoundary } from './ui';

signalAppLoaded();

const router = createRouter({ routeTree });

// The connection screen (index.html) leaves once the first page is on screen:
// its routes and their chunks resolved, then two frames for React to commit.
const stopWatching = router.subscribe('onResolved', () => {
  stopWatching();
  requestAnimationFrame(() => requestAnimationFrame(signalAppReady));
});

// Loaded once the connection screen is gone: its button would float over it.
const ReactQueryDevtools = lazy(async () => {
  await whenBootScreenGone();
  const { ReactQueryDevtools: Devtools } =
    await import('@tanstack/react-query-devtools');
  return { default: Devtools };
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
    },
  },
});

const rootElement = document.getElementById('root')!;
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement, {
    // A crash shows its message rather than waiting behind the screen.
    onCaughtError: signalAppReady,
    onUncaughtError: (error) => {
      signalAppReady();
      reportError(error);
    },
  });
  root.render(
    <StrictMode>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
          {import.meta.env.DEV ? (
            <Suspense fallback={null}>
              <ReactQueryDevtools initialIsOpen={false} />
            </Suspense>
          ) : null}
        </QueryClientProvider>
      </ErrorBoundary>
    </StrictMode>,
  );
}
