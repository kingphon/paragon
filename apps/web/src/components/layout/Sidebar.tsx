import { NavLink } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

const navItems = [
  { to: '/quests', label: 'Quest Board' },
  { to: '/profile', label: 'Profile' },
  { to: '/seasons', label: 'Seasons' },
  { to: '/settings', label: 'Settings' },
];

export function Sidebar() {
  const { user } = useAuth();

  return (
    <aside className="flex h-screen w-60 flex-col border-r border-rpg-border/20 bg-[var(--sidebar)]">
      <div className="p-6">
        <h1 className="font-heading text-2xl text-rpg-gold">QuestLog</h1>
        <p className="mt-1 text-xs text-rpg-parchment/50">
          {user?.email}
        </p>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `block rounded-md px-3 py-2 text-sm transition-colors ${
                isActive
                  ? 'bg-rpg-dark text-rpg-gold'
                  : 'text-rpg-parchment/70 hover:bg-rpg-dark/50 hover:text-rpg-parchment'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-rpg-border/20 p-3">
        <button
          onClick={() => supabase.auth.signOut()}
          className="w-full rounded-md px-3 py-2 text-left text-sm text-rpg-parchment/50 hover:bg-rpg-dark/50 hover:text-rpg-parchment transition-colors"
        >
          Sign Out
        </button>
      </div>
    </aside>
  );
}
