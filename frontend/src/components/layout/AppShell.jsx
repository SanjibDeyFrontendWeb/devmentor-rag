import {
  BookOpen,
  BrainCircuit,
  CalendarCheck,
  CornerDownLeft,
  Home,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '@/context/AuthContext';
import { useHealth } from '@/hooks/queries';
import { cn } from '@/lib/utils';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/library', label: 'Library', icon: BookOpen },
    ],
  },
  {
    label: 'Learn',
    items: [
      { to: '/chat', label: 'Chat', icon: MessageSquare },
      { to: '/voice', label: 'Voice', icon: Mic },
    ],
  },
  {
    label: 'Practice',
    items: [
      { to: '/flashcards', label: 'Flashcards', icon: Layers },
      { to: '/quizzes', label: 'Quizzes', icon: BrainCircuit },
      { to: '/plan', label: 'Study plan', icon: CalendarCheck },
    ],
  },
];
const NAV = NAV_GROUPS.flatMap((g) => g.items);

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** Brand mark + wordmark. Text colour is inherited. */
export function Logo({ className, markOnly = false }) {
  return (
    <div className={cn('flex items-center gap-2.5 font-semibold tracking-[-0.02em]', className)}>
      <span className="relative flex size-8 items-center justify-center rounded-[10px] bg-indigo-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_2px_6px_-2px_rgb(120_40_10/0.5)]">
        <svg viewBox="0 0 32 32" className="size-5" aria-hidden>
          <path
            d="M12 10.5 7.5 16l4.5 5.5M20 10.5l4.5 5.5-4.5 5.5"
            stroke="currentColor"
            strokeWidth="2.6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="16" r="2.1" fill="#fde7b0" />
        </svg>
      </span>
      {!markOnly && <span className="text-[17px]">DevMentor</span>}
    </div>
  );
}

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function Avatar({ name, className }) {
  return (
    <span
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full bg-ink text-[13px] font-semibold text-white ring-2 ring-white',
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

function Sidebar({ onNavigate, onSearch }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  // Leave the protected area first, so the route guard doesn't bounce to /login.
  const signOut = () => {
    navigate('/', { replace: true });
    void logout();
  };
  const { data: health } = useHealth();
  const aiOff = health && (!health.ai.chat || !health.ai.embeddings);

  return (
    <div className="flex h-full flex-col border-r border-slate-200/80 bg-slate-50/80 backdrop-blur-xl">
      <div className="flex h-16 items-center px-5">
        <Link to="/" onClick={onNavigate} aria-label="DevMentor home" className="rounded-lg">
          <Logo className="text-slate-900" />
        </Link>
      </div>

      <div className="px-3 pb-2">
        <button
          onClick={onSearch}
          className="group flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-400 shadow-soft transition-colors hover:border-slate-300 hover:text-slate-600"
        >
          <Search className="size-4" />
          <span className="flex-1 text-left">Jump to…</span>
          <kbd className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-sans text-[11px] font-medium text-slate-500">
            {isMac ? '⌘' : 'Ctrl'} K
          </kbd>
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label="Main">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200',
                      isActive
                        ? 'bg-white text-slate-900 shadow-soft ring-1 ring-slate-200/80'
                        : 'text-slate-500 hover:bg-white/70 hover:text-slate-900',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute -left-3 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-indigo-500" />
                      )}
                      <Icon
                        className={cn(
                          'size-[18px] transition-colors',
                          isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600',
                        )}
                      />
                      {label}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-2 p-3">
        {aiOff && (
          <div className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-800 ring-1 ring-amber-200">
            AI keys are not configured on the server. Browsing works; AI features will show an error.
          </div>
        )}
        {health && !aiOff && health.ai.provider === 'gemini' && (
          <div
            className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200/80"
            title={`Model: ${health.ai.model}`}
          >
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            Free demo mode · Gemini + Groq
          </div>
        )}
        <div className="flex items-center gap-3 rounded-2xl bg-white p-2.5 shadow-soft ring-1 ring-slate-200/80">
          <Avatar name={user?.name} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900">{user?.name}</p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
          </div>
          <button
            onClick={signOut}
            className="cursor-pointer rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------- Command palette */
const ACTIONS = [
  { to: '/chat', label: 'Ask a new question', hint: 'Chat', icon: Sparkles },
  { to: '/library', label: 'Upload a PDF', hint: 'Library', icon: BookOpen },
  { to: '/plan', label: 'Plan my study week', hint: 'Agent', icon: CalendarCheck },
  { to: '/', label: 'Go to homepage', hint: 'Site', icon: Home },
];

function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);

  const items = useMemo(() => {
    const all = [...NAV.map((n) => ({ to: n.to, label: n.label, hint: 'Page', icon: n.icon })), ...ACTIONS];
    const term = q.trim().toLowerCase();
    return term ? all.filter((i) => i.label.toLowerCase().includes(term)) : all;
  }, [q]);

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);
  useEffect(() => setActive(0), [q]);

  if (!open) return null;
  const go = (item) => {
    onClose();
    navigate(item.to);
  };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(items.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter' && items[active]) {
      go(items[active]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex animate-fade-in items-start justify-center bg-slate-950/30 px-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Jump to"
        className="w-full max-w-lg animate-scale-in overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-900/10"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-100 px-4">
          <Search className="size-4 text-slate-400" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search pages and actions…"
            className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-slate-400"
            aria-label="Search pages and actions"
          />
          <kbd className="rounded-md border border-slate-200 px-1.5 py-0.5 text-[11px] text-slate-400">Esc</kbd>
        </div>
        <ul className="max-h-80 overflow-y-auto p-2" role="listbox">
          {items.length === 0 && <li className="px-3 py-8 text-center text-sm text-slate-500">No matches.</li>}
          {items.map((item, i) => {
            const Icon = item.icon;
            return (
              <li key={item.label} role="option" aria-selected={i === active}>
                <button
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(item)}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors',
                    i === active ? 'bg-indigo-50 text-indigo-900' : 'text-slate-700',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-8 items-center justify-center rounded-lg ring-1',
                      i === active
                        ? 'bg-white text-indigo-600 ring-indigo-200'
                        : 'bg-slate-50 text-slate-500 ring-slate-200',
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="flex-1 font-medium">{item.label}</span>
                  <span className="text-xs text-slate-400">{item.hint}</span>
                  {i === active && <CornerDownLeft className="size-3.5 text-indigo-400" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export function AppShell() {
  const [open, setOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

  const openPalette = useCallback(() => {
    setOpen(false);
    setPaletteOpen(true);
  }, []);
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="flex h-full bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="hidden w-[264px] shrink-0 lg:block">
        <div className="fixed inset-y-0 w-[264px]">
          <Sidebar onSearch={openPalette} />
        </div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 animate-fade-in bg-slate-950/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-[290px] max-w-[85vw] animate-[page-in_0.4s_var(--ease-out-expo)] bg-slate-50 shadow-2xl">
            <Sidebar onNavigate={() => setOpen(false)} onSearch={openPalette} />
            <button
              className="absolute right-3 top-4 cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-900"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>
      )}

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* 56px + 1px border = 57px; Chat and Study plan size themselves against this. */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-slate-200/80 bg-white/80 px-3 backdrop-blur-xl lg:hidden">
          <button
            onClick={() => setOpen(true)}
            className="cursor-pointer rounded-lg p-2 text-slate-700 hover:bg-slate-100"
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>
          <Link to="/dashboard" aria-label="Dashboard">
            <Logo className="text-slate-900" />
          </Link>
          <button
            onClick={openPalette}
            className="ml-auto cursor-pointer rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Search"
          >
            <Search className="size-5" />
          </button>
        </header>
        <main className="flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/** Standard padded page container, with a soft entrance. */
export function Page({ children, className }) {
  return (
    <div className={cn('mx-auto w-full max-w-6xl animate-page-in px-4 py-6 sm:px-6 lg:px-10 lg:py-10', className)}>
      {children}
    </div>
  );
}
