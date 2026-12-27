import { useEffect, useState } from 'react';
import LandingPage from './components/auth/LandingPage';
import FrontDesk from './components/frontdesk/FrontDesk';
import Header from './components/layout/Header';
import OwnerDashboard from './components/owner/OwnerDashboard';
import UserAccounts from './components/owner/UserAccounts';
import { BACKGROUND_MINUTES, INACTIVITY_MINUTES } from './config/defaults';
import { useAuth } from './hooks/useAuth';
import { useAutoCheckout } from './hooks/useAutoCheckout';
import { useInactivityLogout } from './hooks/useInactivityLogout';
import { useInnData } from './hooks/useInnData';
import { useTheme } from './hooks/useTheme';
import { ToastProvider, useToast } from './hooks/useToast';
import type { View } from './types';

function Shell() {
  const data = useInnData();
  useAutoCheckout(data);
  const { role, restoring, login, logout } = useAuth();
  const [onAccounts, setOnAccounts] = useState(() =>
    /\/useraccounts\/?$/i.test(window.location.pathname),
  );
  const leaveAccounts = () => {
    window.history.replaceState(null, '', './');
    setOnAccounts(false);
  };
  // Anyone but the owner just sees their normal screen, with the address reset.
  useEffect(() => {
    if (onAccounts && !restoring && role !== 'owner') leaveAccounts();
  }, [onAccounts, restoring, role]);
  // The database only answers signed-in users, so load again after signing in.
  const { reload } = data;
  useEffect(() => {
    if (role) void reload();
  }, [role, reload]);
  const { theme, toggleTheme } = useTheme();
  const [view, setView] = useState<View>('frontdesk');
  const toast = useToast();

  // Back to the landing page after a period of inactivity, or when the app was left in the background.
  useInactivityLogout({
    active: role !== null,
    inactivityMinutes: INACTIVITY_MINUTES,
    backgroundMinutes: BACKGROUND_MINUTES,
    onTimeout: (reason) => {
      logout();
      toast(
        reason === 'inactive'
          ? `Signed out after ${INACTIVITY_MINUTES} minutes of inactivity.`
          : 'Signed out because the app was closed or in the background.',
        'info',
      );
    },
  });

  if (restoring) return <div className="py-24 text-center text-muted">Loading…</div>;

  if (!role) {
    return (
      <LandingPage
        innName={data.settings.innName}
        tagline={data.settings.tagline}
        theme={theme}
        onToggleTheme={toggleTheme}
        onLogin={(u, p) => {
          setView('frontdesk');
          return login(u, p);
        }}
      />
    );
  }

  // Front-desk staff can never reach the owner dashboard, even via stale state.
  const activeView: View = role === 'owner' ? view : 'frontdesk';

  // On a portrait phone the Front Desk screen is fixed to the screen height (no page
  // scrolling); the owner dashboard still scrolls normally.
  const showAccounts = onAccounts && role === 'owner';
  const fixedOnPhone = !showAccounts && activeView === 'frontdesk';

  return (
    <div
      className={
        'flex min-h-screen flex-col bg-base text-ink ' +
        (fixedOnPhone ? 'phone:h-dvh phone:min-h-0 phone:overflow-hidden' : '')
      }
    >
      <Header
        view={activeView}
        onViewChange={(v) => {
          leaveAccounts();
          setView(v);
        }}
        innName={data.settings.innName}
        role={role}
        onLogout={logout}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col px-5 py-6 phone:min-h-0 phone:px-3 phone:py-3">
        {data.error && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-overdue-bright bg-overdue/10 px-4 py-3 text-sm text-overdue-bright"
          >
            <span>Couldn't reach the database: {data.error}</span>
            <button onClick={() => void data.reload()} className="btn-outline px-3 py-1 text-xs">
              Retry
            </button>
          </div>
        )}

        {showAccounts ? (
          <UserAccounts onBack={leaveAccounts} />
        ) : !data.ready ? (
          <div className="py-24 text-center text-muted">Loading front desk…</div>
        ) : activeView === 'frontdesk' ? (
          <FrontDesk data={data} />
        ) : (
          <OwnerDashboard data={data} />
        )}
      </main>

      <footer
        className={
          'mx-auto w-full max-w-screen-2xl px-5 pb-6 text-xs text-muted ' +
          (fixedOnPhone ? 'phone:hidden' : '')
        }
      >
        {data.mode === 'supabase'
          ? 'Connected to Supabase — changes sync live across all devices.'
          : "Local mode — data is saved in this browser only and isn't shared between devices. Add your Supabase keys to .env to sync (see README)."}
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Shell />
    </ToastProvider>
  );
}
