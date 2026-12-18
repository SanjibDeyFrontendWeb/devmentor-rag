import {
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  CalendarCheck,
  Check,
  Eye,
  EyeOff,
  Layers,
  Lock,
  Mail,
  MessageSquare,
  ShieldCheck,
  User,
} from 'lucide-react';
import { forwardRef, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Logo } from '@/components/layout/AppShell';
import { Aurora } from '@/components/motion';
import { Copyright } from '@/components/SiteFooter';
import { Button, ErrorState, Label } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { errorMessage } from '@/lib/api';
import { cn } from '@/lib/utils';

/* ---------------------------------------------------------- Showcase */
const SLIDES = [
  {
    icon: MessageSquare,
    label: 'Chat with citations',
    body: (
      <>
        <p className="ml-auto w-fit rounded-2xl rounded-br-md bg-indigo-500 px-3 py-2 text-[13px] text-white">
          Why use <code className="font-mono">React.memo</code>?
        </p>
        <p className="mt-3 rounded-2xl rounded-tl-md bg-white/[0.06] p-3 text-[13px] leading-relaxed text-slate-200 ring-1 ring-white/10">
          It skips re-rendering when props are unchanged
          <span className="mx-1 rounded bg-indigo-400/20 px-1 text-[11px] text-indigo-200">1</span>, which helps with
          expensive child trees.
        </p>
        <p className="mt-2 text-[11px] text-slate-500">Source · react-docs.pdf · p. 204</p>
      </>
    ),
  },
  {
    icon: Layers,
    label: 'Spaced-repetition flashcards',
    body: (
      <div className="grid grid-cols-3 gap-2">
        {[
          ['Again', '1m', 'text-rose-300'],
          ['Good', '3d', 'text-orange-300'],
          ['Easy', '7d', 'text-amber-200'],
        ].map(([l, t, c]) => (
          <div key={l} className="rounded-xl bg-white/[0.06] p-3 text-center ring-1 ring-white/10">
            <p className={cn('text-[13px] font-medium', c)}>{l}</p>
            <p className="mt-1 text-[11px] text-slate-500">{t}</p>
          </div>
        ))}
        <p className="col-span-3 mt-1 rounded-xl bg-white/[0.06] p-3 text-[13px] text-slate-200 ring-1 ring-white/10">
          What does <code className="font-mono text-amber-100">git rebase</code> rewrite?
        </p>
      </div>
    ),
  },
  {
    icon: BrainCircuit,
    label: 'Quizzes with explanations',
    body: (
      <div className="flex items-center gap-5">
        <div className="relative size-20 shrink-0">
          <svg viewBox="0 0 36 36" className="size-20 -rotate-90">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgb(255 255 255 / 0.1)" strokeWidth="3" />
            <circle
              cx="18"
              cy="18"
              r="15.5"
              fill="none"
              stroke="url(#qg)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="97.4"
              strokeDashoffset="19.5"
            />
            <defs>
              <linearGradient id="qg">
                <stop offset="0" stopColor="#f0a070" />
                <stop offset="1" stopColor="#fde7b0" />
              </linearGradient>
            </defs>
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-lg font-semibold">8/10</span>
        </div>
        <div className="space-y-1.5 text-[13px] text-slate-300">
          <p className="flex items-center gap-2">
            <Check className="size-3.5 text-amber-200" /> Closures
          </p>
          <p className="flex items-center gap-2">
            <Check className="size-3.5 text-amber-200" /> Event loop
          </p>
          <p className="flex items-center gap-2 text-slate-500">
            <span className="size-3.5 rounded-full ring-1 ring-rose-300/60" /> Review: Promises
          </p>
        </div>
      </div>
    ),
  },
  {
    icon: CalendarCheck,
    label: 'An agent that plans your week',
    body: (
      <div className="space-y-2">
        {[
          ['Mon', 'Read: Hooks, ch. 3', 'bg-orange-400'],
          ['Wed', 'Quiz: state & effects', 'bg-stone-400'],
          ['Fri', 'Build: a todo app', 'bg-amber-200'],
        ].map(([d, t, c]) => (
          <div key={d} className="flex items-center gap-3 rounded-xl bg-white/[0.06] px-3 py-2.5 ring-1 ring-white/10">
            <span className={cn('h-6 w-1 rounded-full', c)} />
            <span className="w-8 text-[11px] font-medium uppercase text-slate-500">{d}</span>
            <span className="text-[13px] text-slate-200">{t}</span>
          </div>
        ))}
      </div>
    ),
  },
];

function Showcase() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % SLIDES.length), 4200);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="w-full max-w-md">
      <div className="glass-dark relative h-[236px] overflow-hidden rounded-3xl p-5">
        {SLIDES.map((s, n) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              aria-hidden={n !== i}
              className={cn(
                'absolute inset-5 transition-all duration-700 ease-[var(--ease-out-expo)]',
                n === i ? 'translate-y-0 opacity-100 blur-0' : 'pointer-events-none translate-y-4 opacity-0 blur-sm',
              )}
            >
              <p className="mb-4 flex items-center gap-2 text-xs font-medium text-slate-300">
                <span className="flex size-6 items-center justify-center rounded-md bg-white/10">
                  <Icon className="size-3.5 text-amber-200" />
                </span>
                {s.label}
              </p>
              {s.body}
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex gap-1.5">
        {SLIDES.map((s, n) => (
          <button
            key={s.label}
            onClick={() => setI(n)}
            aria-label={`Show: ${s.label}`}
            className="h-1 flex-1 cursor-pointer overflow-hidden rounded-full bg-white/10"
          >
            <span
              key={n === i ? `on-${i}` : 'off'}
              className={cn(
                'block h-full origin-left rounded-full bg-white/70',
                n === i ? 'animate-[grow-x_4.2s_linear_both]' : n < i ? 'scale-x-100' : 'scale-x-0',
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Layout */
function AuthLayout({ title, accent, subtitle, switchText, switchLink, switchLabel, children }) {
  return (
    <div className="flex min-h-full bg-white">
      {/* Brand panel (desktop) */}
      <aside className="noise relative isolate hidden w-[46%] max-w-[680px] flex-col justify-between overflow-hidden bg-ink p-10 text-white lg:flex xl:p-14">
        <Aurora />
        <div aria-hidden className="bg-grid absolute inset-0" />
        <Link to="/" aria-label="DevMentor home" className="relative w-fit rounded-lg">
          <Logo className="text-white" />
        </Link>
        <div className="relative">
          <h2 className="max-w-md text-[40px] font-semibold leading-[1.05] tracking-[-0.04em] xl:text-5xl">
            Learn any stack from{' '}
            <span className="font-display-accent text-accent-light pr-1 text-[1.12em]">your own docs.</span>
          </h2>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-slate-400">
            Upload documentation, books and notes. DevMentor answers with citations, quizzes you on real code and plans
            your roadmap.
          </p>
          <div className="mt-10">
            <Showcase />
          </div>
        </div>
        <div className="relative flex items-center justify-between">
          <Copyright className="text-slate-500" />
          <Link to="/" className="text-xs text-slate-400 transition-colors hover:text-white">
            Back to home
          </Link>
        </div>
      </aside>

      {/* Form side */}
      <div className="relative flex min-h-full flex-1 flex-col">
        {/* Mobile brand band */}
        <div className="noise relative isolate overflow-hidden bg-ink px-5 pb-20 pt-5 text-white lg:hidden">
          <Aurora className="opacity-80" />
          <div className="relative flex items-center justify-between">
            <Link to="/" aria-label="DevMentor home" className="rounded-lg">
              <Logo className="text-white" />
            </Link>
            <Link
              to="/"
              className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs text-slate-200 ring-1 ring-white/10"
            >
              <ArrowLeft className="size-3.5" /> Home
            </Link>
          </div>
          <p className="relative mt-8 text-[26px] font-semibold leading-tight tracking-[-0.035em]">
            Learn from <span className="font-display-accent text-accent-light pr-1 text-[1.12em]">your own docs.</span>
          </p>
        </div>

        {/* Desktop top bar */}
        <div className="hidden items-center justify-between px-10 py-7 lg:flex">
          <Link
            to="/"
            className="group flex items-center gap-1.5 text-sm text-slate-500 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" /> Back to home
          </Link>
          <p className="text-sm text-slate-500">
            {switchText}{' '}
            <Link to={switchLink} className="font-medium text-slate-900 underline-offset-4 hover:underline">
              {switchLabel}
            </Link>
          </p>
        </div>

        <div className="relative -mt-12 flex flex-1 items-start justify-center px-4 pb-10 lg:mt-0 lg:items-center lg:px-10">
          <div aria-hidden className="bg-grid-light pointer-events-none absolute inset-0 hidden lg:block" />
          <div className="relative w-full max-w-[400px] animate-page-in rounded-3xl bg-white p-6 shadow-lift ring-1 ring-slate-200/70 sm:p-8 lg:bg-transparent lg:p-0 lg:shadow-none lg:ring-0">
            <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.035em] text-slate-900 sm:text-[34px]">
              {title} <span className="font-display-accent text-accent pr-1 text-[1.12em]">{accent}</span>
            </h1>
            <p className="mb-8 mt-2 text-[15px] text-slate-500">{subtitle}</p>
            {children}
            <p className="mt-8 text-center text-sm text-slate-500 lg:hidden">
              {switchText}{' '}
              <Link to={switchLink} className="font-medium text-indigo-600 hover:underline">
                {switchLabel}
              </Link>
            </p>
            <p className="mt-8 flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck className="size-3.5 text-emerald-500" /> Passwords are hashed · secure httpOnly session
            </p>
          </div>
        </div>
        <Copyright className="pb-6 text-center lg:hidden" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Inputs */
const IconInput = forwardRef(function IconInput({ icon: Icon, className, trailing, ...props }, ref) {
  return (
    <div className="group relative">
      <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-indigo-500" />
      <input
        ref={ref}
        className={cn(
          'h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-[15px] text-slate-900 shadow-soft transition-[border-color,box-shadow] duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/12',
          trailing && 'pr-11',
          className,
        )}
        {...props}
      />
      {trailing}
    </div>
  );
});

function PasswordInput(props) {
  const [show, setShow] = useState(false);
  return (
    <IconInput
      icon={Lock}
      type={show ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      }
      {...props}
    />
  );
}

function strength(pw) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}
const STRENGTH = [
  ['Too short', 'bg-rose-400', 'text-rose-600'],
  ['Weak', 'bg-rose-400', 'text-rose-600'],
  ['Fair', 'bg-amber-400', 'text-amber-600'],
  ['Good', 'bg-sky-500', 'text-sky-600'],
  ['Strong', 'bg-emerald-500', 'text-emerald-600'],
];

function StrengthMeter({ password }) {
  if (!password) return null;
  const s = password.length < 8 ? 0 : Math.max(1, strength(password));
  const [label, bar, text] = STRENGTH[s];
  return (
    <div className="animate-fade-in">
      <div className="mt-2.5 flex gap-1.5">
        {[1, 2, 3, 4].map((n) => (
          <span
            key={n}
            className={cn('h-1 flex-1 rounded-full transition-colors duration-300', n <= s ? bar : 'bg-slate-200')}
          />
        ))}
      </div>
      <p className={cn('mt-1.5 text-xs font-medium', text)}>{label}</p>
    </div>
  );
}

/* ------------------------------------------------------------ Pages */
export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      navigate(location.state?.from ?? '/dashboard', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Welcome"
      accent="back."
      subtitle="Sign in to pick up where you left off."
      switchText="New to DevMentor?"
      switchLink="/register"
      switchLabel="Create an account"
    >
      <form onSubmit={onSubmit} className="space-y-5">
        {error && <ErrorState message={error} />}
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <IconInput
            icon={Mail}
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Your password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <Button type="submit" size="lg" className="group w-full" loading={busy}>
          Sign in
          {!busy && <ArrowRight className="transition-transform group-hover:translate-x-0.5" />}
        </Button>
      </form>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) return setError('Password must be at least 8 characters');
    setBusy(true);
    try {
      await register(form.name, form.email, form.password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Start"
      accent="learning."
      subtitle="Create a free account. It takes less than a minute."
      switchText="Already have an account?"
      switchLink="/login"
      switchLabel="Sign in"
    >
      <form onSubmit={onSubmit} className="space-y-5">
        {error && <ErrorState message={error} />}
        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>
          <IconInput
            icon={User}
            id="name"
            autoComplete="name"
            placeholder="Ada Lovelace"
            required
            minLength={2}
            autoFocus
            value={form.name}
            onChange={set('name')}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <IconInput
            icon={Mail}
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            required
            value={form.email}
            onChange={set('email')}
          />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <div className="mt-2">
            <PasswordInput
              id="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              required
              minLength={8}
              value={form.password}
              onChange={set('password')}
            />
          </div>
          <StrengthMeter password={form.password} />
        </div>
        <Button type="submit" size="lg" className="group w-full" loading={busy}>
          Create account
          {!busy && <ArrowRight className="transition-transform group-hover:translate-x-0.5" />}
        </Button>
      </form>
    </AuthLayout>
  );
}
