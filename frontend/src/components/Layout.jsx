import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useUser } from '../UserContext.jsx';
import ErrorBoundary from './ErrorBoundary.jsx';
import { ErrorState, Loading } from './States.jsx';

const NAV = [
  { to: '/', label: 'Shënimet e mia', count: 'own', end: true },
  { to: '/shared', label: 'Të ndara me mua', count: 'shared' },
  { to: '/trash', label: 'Koshi', count: 'trash' },
];

function SidebarContent({ onNavigate }) {
  const { users, userId, setUserId, counts } = useUser();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  function changeUser(e) {
    setUserId(Number(e.target.value));
    // a note page may not exist for the new user
    if (pathname.startsWith('/notes/')) navigate('/');
    onNavigate?.();
  }

  return (
    <>
      <h2 className="px-5 pt-5 pb-4 text-base font-semibold">Shënime Takimesh</h2>

      <nav className="flex flex-col gap-0.5 px-3 text-sm">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center justify-between rounded-md px-2.5 py-1.5 ${
                isActive
                  ? 'bg-brand-50 font-medium text-brand-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`
            }
          >
            <span>{item.label}</span>
            <span className="text-xs text-slate-500">{counts?.[item.count] ?? ''}</span>
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto border-t border-slate-200 p-3">
        <label htmlFor="user-picker" className="text-xs text-slate-500">
          Përdoruesi
        </label>
        <select
          id="user-picker"
          value={userId ?? ''}
          onChange={changeUser}
          className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-sm"
        >
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}

export default function Layout() {
  const { userId, usersError } = useUser();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // close the mobile menu when the page changes
  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <div className="flex h-dvh flex-col md:flex-row">
      {/* desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-slate-50 md:flex">
        <SidebarContent />
      </aside>

      {/* mobile top bar */}
      <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 md:hidden">
        <button
          onClick={() => setMenuOpen(true)}
          aria-label="Hap menunë"
          className="rounded-md border border-slate-200 px-2.5 py-1 text-lg leading-none"
        >
          ☰
        </button>
        <span className="font-semibold">Shënime Takimesh</span>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setMenuOpen(false)} />
          <aside className="relative flex h-full w-64 flex-col bg-slate-50 shadow-xl">
            <button
              onClick={() => setMenuOpen(false)}
              aria-label="Mbyll menunë"
              className="absolute top-4 right-4 text-slate-500"
            >
              ✕
            </button>
            <SidebarContent onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <main className="min-w-0 flex-1 overflow-y-auto bg-white">
        {usersError ? (
          <ErrorState error={usersError} />
        ) : !userId ? (
          <Loading />
        ) : (
          // new key = everything below starts fresh for the chosen user
          <ErrorBoundary resetKey={pathname}>
            <Outlet key={userId} />
          </ErrorBoundary>
        )}
      </main>
    </div>
  );
}
