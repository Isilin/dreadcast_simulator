import { Outlet, createRootRoute } from '@tanstack/react-router';

import { AccountMenuItem, PseudoDialog } from '@/feature/account';
import { AuthAccessButton, AuthBootstrap } from '@/feature/auth';
import { ThemeProvider } from '@/feature/theme';
import {
  AppShell,
  NotFoundPage,
  ThemeToggle,
  type AppShellNavLink,
} from '@/ui';
import Routes from '@/utils/routes';

const NAV_LINKS: AppShellNavLink[] = [
  { to: Routes.home, label: 'Atelier', exact: true },
  { to: Routes.community, label: 'Communauté' },
];

export const Route = createRootRoute({
  // Inside the shell: the header and the navigation stay on a dead link.
  notFoundComponent: NotFoundPage,
  component: () => (
    <AuthBootstrap>
      <ThemeProvider>
        <AppShell
          nav={NAV_LINKS}
          actions={
            <>
              <ThemeToggle />
              <AuthAccessButton
                renderExtraMenuItems={(closeMenu) => (
                  <AccountMenuItem onSelect={closeMenu} />
                )}
              />
            </>
          }
        >
          <Outlet />
        </AppShell>
        <PseudoDialog />
      </ThemeProvider>
    </AuthBootstrap>
  ),
});
