import { Outlet, NavLink } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { SeasonBar } from '../season/SeasonBar';

export function AppLayout() {
  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      {/* Main content */}
      <div className="flex flex-1 flex-col">
        <SeasonBar />
        <main className="flex-1 p-4 pb-20 lg:p-6 lg:pb-6">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 flex border-t border-rpg-border/20 bg-rpg-dark lg:hidden">
        <MobileNavLink to="/quests" label="Quests" />
        <MobileNavLink to="/profile" label="Profile" />
        <MobileNavLink to="/seasons" label="Seasons" />
        <MobileNavLink to="/settings" label="Settings" />
      </nav>
    </div>
  );
}

function MobileNavLink({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex flex-1 flex-col items-center gap-1 py-3 text-xs transition-colors ${
          isActive ? 'text-rpg-gold' : 'text-rpg-parchment/60 hover:text-rpg-gold'
        }`
      }
    >
      <span className="font-body">{label}</span>
    </NavLink>
  );
}
