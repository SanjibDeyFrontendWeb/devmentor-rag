import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bot,
  BrainCircuit,
  Briefcase,
  Building2,
  CalendarCheck,
  Check,
  ChevronDown,
  Cpu,
  Database,
  FileText,
  GraduationCap,
  Layers,
  Menu,
  MessageSquare,
  Mic,
  Search,
  SearchX,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Logo } from '@/components/layout/AppShell';
import { Aurora, CountUp, Reveal, spotlight, useInView, useScrolled, useTypewriter } from '@/components/motion';
import { Circled, DoodleArrow, HandNote, Squiggle } from '@/components/doodles';
import { SiteFooter } from '@/components/SiteFooter';
import { Button } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

const SECTIONS = [
  { id: 'features', label: 'Features' },
  { id: 'how-rag-works', label: 'How it works' },
  { id: 'get-started', label: 'Get started' },
  { id: 'use-cases', label: 'Use cases' },
  { id: 'faq', label: 'FAQ' },
];

const STACK = [
  'React 19',
  'Vercel AI SDK',
  'MongoDB Atlas Vector Search',
  'Google Gemini',
  'Anthropic Claude',
  'Whisper speech-to-text',
  'Express 5',
  'Zod schemas',
  'Tailwind CSS v4',
  'Hybrid retrieval',
];

/* ================================================================= Page */
export function HomePage() {
  const { user } = useAuth();
  const signedIn = Boolean(user);

  return (
    <div className="bg-slate-50 text-slate-900">
      <SiteHeader signedIn={signedIn} />
      <main>
        <Hero signedIn={signedIn} />
        <StackMarquee />
        <Statement />
        <Features />
        <HowRagWorks />
        <GetStarted signedIn={signedIn} />
        <UseCases />
        <Faq />
        <CallToAction signedIn={signedIn} />
      </main>
      <SiteFooter />
    </div>
  );
}

/* =============================================================== Header */
function SiteHeader({ signedIn }) {
  const [open, setOpen] = useState(false);
  const scrolled = useScrolled(12);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300',
        scrolled ? 'border-slate-200 bg-slate-50/85 backdrop-blur-xl' : 'border-transparent bg-transparent',
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-4 sm:px-6">
        <Link to="/" aria-label="DevMentor home" className="rounded-lg">
          <Logo className="text-ink" />
        </Link>
        <nav className="hidden items-center gap-7 md:flex" aria-label="Sections">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="relative text-sm text-slate-600 transition-colors after:absolute after:-bottom-1 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-ink after:transition-transform after:duration-300 hover:text-ink hover:after:scale-x-100"
            >
              {s.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-1 md:flex">
          {signedIn ? (
            <Link to="/dashboard">
              <Button variant="dark" size="sm" className="h-9 px-4 text-sm">
                Open dashboard <ArrowRight />
              </Button>
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:text-ink"
              >
                Sign in
              </Link>
              <Link to="/register">
                <Button variant="dark" size="sm" className="h-9 px-4 text-sm">
                  Get started
                </Button>
              </Link>
            </>
          )}
        </div>
        <button
          onClick={() => setOpen(true)}
          className="ml-auto cursor-pointer rounded-lg p-2 text-ink hover:bg-slate-200/60 md:hidden"
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="mobile-menu"
        >
          <Menu className="size-5" />
        </button>
      </div>

      {open && (
        <div
          id="mobile-menu"
          className="fixed inset-0 z-[70] flex animate-fade-in flex-col bg-slate-50 px-5 pb-8 pt-4 md:hidden"
        >
          <div className="flex h-12 items-center justify-between">
            <Logo className="text-ink" />
            <button
              onClick={() => setOpen(false)}
              className="cursor-pointer rounded-lg p-2 text-ink hover:bg-slate-200/60"
              aria-label="Close menu"
            >
              <X className="size-5" />
            </button>
          </div>
          <nav className="mt-10 flex flex-col" aria-label="Sections">
            {SECTIONS.map((s, i) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                onClick={() => setOpen(false)}
                style={{ animationDelay: `${60 + i * 50}ms` }}
                className="flex animate-page-in items-baseline gap-4 border-b border-slate-200 py-4 text-[28px] font-medium tracking-tight text-ink"
              >
                <span className="font-mono text-xs text-slate-400">0{i + 1}</span>
                {s.label}
              </a>
            ))}
          </nav>
          <HandNote className="mt-8 self-start text-slate-500">pick a section, or just start ↓</HandNote>
          <div className="mt-auto grid gap-3">
            {signedIn ? (
              <Link to="/dashboard" onClick={() => setOpen(false)}>
                <Button variant="dark" size="lg" className="w-full">
                  Open dashboard <ArrowRight />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/register" onClick={() => setOpen(false)}>
                  <Button variant="dark" size="lg" className="w-full">
                    Get started free <ArrowRight />
                  </Button>
                </Link>
                <Link to="/login" onClick={() => setOpen(false)}>
                  <Button variant="outline" size="lg" className="w-full">
                    Sign in
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

/* ================================================================= Hero */
function Hero({ signedIn }) {
  return (
    <section className="relative overflow-hidden pb-24 pt-32 sm:pb-32 sm:pt-40">
      <div aria-hidden className="bg-grid-light absolute inset-0" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <a
            href="#features"
            className="group inline-flex -rotate-1 animate-page-in items-center gap-2 rounded-full border border-slate-300 bg-white py-1 pl-1.5 pr-3 text-xs text-slate-600 shadow-soft transition-transform hover:rotate-0"
          >
            <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-900">New</span>
            Voice mode & a study-plan agent
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </a>

          <h1 className="mt-8 animate-page-in text-[44px] font-semibold leading-[1.02] tracking-[-0.045em] text-ink [animation-delay:80ms] sm:text-6xl lg:text-[78px]">
            Your docs, turned
            <br className="hidden sm:block" /> into a{' '}
            <span className="relative inline-block whitespace-nowrap">
              <span className="font-display-accent text-accent pr-1 text-[1.12em] tracking-normal">mentor.</span>
              <Squiggle
                className="absolute -bottom-1 left-0 h-3 w-full text-indigo-500 sm:-bottom-2 sm:h-4"
                delay={900}
              />
            </span>
          </h1>
          <p className="mx-auto mt-7 max-w-xl animate-page-in text-[17px] leading-relaxed text-slate-600 [animation-delay:160ms] sm:text-lg">
            DevMentor reads the documentation, books and notes you upload. Then it answers with page citations, quizzes
            you on real code and plans what to study next.
          </p>

          <div className="mt-9 flex animate-page-in flex-col items-center justify-center gap-3 [animation-delay:240ms] sm:flex-row">
            {signedIn ? (
              <Link to="/dashboard" className="w-full sm:w-auto">
                <Button variant="dark" size="xl" className="w-full sm:w-auto">
                  Open your dashboard <ArrowRight />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/register" className="w-full sm:w-auto">
                  <Button variant="dark" size="xl" className="w-full sm:w-auto">
                    Start learning free <ArrowRight />
                  </Button>
                </Link>
                <a href="#how-rag-works" className="w-full sm:w-auto">
                  <Button variant="outline" size="xl" className="w-full bg-white/70 sm:w-auto">
                    See how it works
                  </Button>
                </a>
              </>
            )}
          </div>

          <div className="mt-6 flex animate-page-in justify-center [animation-delay:320ms]">
            <HandNote rotate={-2} className="text-slate-500">
              no setup, no prompt tricks — just bring a PDF
            </HandNote>
          </div>
        </div>

        <ProductPreview />
      </div>
    </section>
  );
}

const DEMO_ANSWER =
  "Use a buffered channel when the sender shouldn't wait for a receiver on every send. Sends only block once the buffer is full [1], so size it to the burst you expect [2].";

function ProductPreview() {
  const [ref, inView] = useInView({ threshold: 0.3 });
  const typed = useTypewriter(DEMO_ANSWER, { start: inView, speed: 22, delay: 700 });
  const done = typed.length >= DEMO_ANSWER.length;

  return (
    <div ref={ref} className="relative mx-auto mt-20 max-w-5xl sm:mt-24">
      {/* handwritten annotations */}
      <div
        className={cn(
          'absolute -top-16 left-2 hidden items-end gap-1 transition-opacity duration-700 md:flex lg:-left-4',
          inView ? 'opacity-100' : 'opacity-0',
        )}
      >
        <HandNote rotate={-5}>your PDFs, not the whole internet</HandNote>
        <DoodleArrow className="mb-[-28px] h-12 w-14 text-slate-500" delay={1200} />
      </div>
      <div
        className={cn(
          'absolute -bottom-20 right-2 hidden items-start gap-1 transition-opacity delay-700 duration-700 md:flex lg:-right-4',
          inView ? 'opacity-100' : 'opacity-0',
        )}
      >
        <DoodleArrow direction="up-left" className="mt-[-30px] h-12 w-14 text-indigo-500" delay={6200} />
        <HandNote rotate={3} className="text-indigo-700">
          every claim points to its page
        </HandNote>
      </div>

      <div
        className={cn(
          'relative rounded-[20px] bg-white p-1.5 shadow-paper ring-1 ring-slate-200 transition-all duration-[1200ms] ease-[var(--ease-out-expo)]',
          inView ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0',
        )}
      >
        <div className="overflow-hidden rounded-[15px] bg-white text-slate-900 ring-1 ring-slate-100">
          <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
            <span className="size-2.5 rounded-full bg-slate-300" />
            <span className="size-2.5 rounded-full bg-slate-300" />
            <span className="size-2.5 rounded-full bg-slate-300" />
            <div className="mx-auto flex items-center gap-1.5 rounded-md bg-white px-3 py-1 text-[11px] text-slate-400 ring-1 ring-slate-200">
              <ShieldCheck className="size-3 text-emerald-600" /> DevMentor · Chat
            </div>
          </div>
          <div className="flex min-h-[380px]">
            <div className="hidden w-52 shrink-0 border-r border-slate-100 bg-slate-50/70 p-3 md:block">
              <Logo className="mb-5 origin-left scale-90 text-ink" />
              {[
                [MessageSquare, 'Chat', true],
                [BookOpen, 'Library'],
                [Layers, 'Flashcards'],
                [BrainCircuit, 'Quizzes'],
                [CalendarCheck, 'Study plan'],
              ].map(([Icon, label, active]) => (
                <div
                  key={label}
                  className={cn(
                    'mb-0.5 flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px]',
                    active ? 'bg-white font-medium shadow-soft ring-1 ring-slate-200' : 'text-slate-500',
                  )}
                >
                  <Icon className={cn('size-3.5', active ? 'text-indigo-600' : 'text-slate-400')} /> {label}
                </div>
              ))}
              <p className="mb-1.5 mt-5 px-2.5 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-400">
                Sources
              </p>
              {['go-handbook.pdf', 'effective-go.pdf'].map((f) => (
                <div key={f} className="flex items-center gap-2 px-2.5 py-1 text-[12px] text-slate-500">
                  <FileText className="size-3.5 text-indigo-500" /> {f}
                </div>
              ))}
            </div>

            <div className="flex min-w-0 flex-1 flex-col bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
                <p className="text-sm font-medium">Go concurrency</p>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  2 sources
                </span>
              </div>
              <div className="flex-1 space-y-5 px-4 py-5 sm:px-6">
                <div className="flex justify-end">
                  <p className="max-w-[80%] rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-sm text-white">
                    When should I use a buffered channel?
                  </p>
                </div>
                <div className="flex gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
                    <Bot className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1 text-[14px] leading-relaxed text-slate-700">
                    <p className="min-h-[4.8em] sm:min-h-[3.2em]">
                      {renderCitations(typed)}
                      {!done && (
                        <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-blink bg-indigo-500" />
                      )}
                    </p>
                    <div
                      className={cn(
                        'transition-all duration-700 ease-[var(--ease-out-expo)]',
                        done ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0',
                      )}
                    >
                      <pre className="mt-3 overflow-hidden rounded-xl bg-ink px-4 py-3 font-mono text-[12.5px] text-slate-200">
                        <span className="text-sky-300">jobs</span> := <span className="text-amber-200">make</span>(
                        <span className="text-rose-300">chan</span> Job, <span className="text-emerald-300">64</span>)
                      </pre>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {['go-handbook · p. 42', 'effective-go · p. 7'].map((c, i) => (
                          <span
                            key={c}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1 text-[11.5px] text-slate-600 ring-1 ring-slate-200"
                          >
                            <span className="flex size-4 items-center justify-center rounded bg-indigo-600 text-[10px] font-semibold text-white">
                              {i + 1}
                            </span>
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="border-t border-slate-100 p-3 sm:p-4">
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-400">
                  Ask about your documents…
                  <span className="ml-auto flex size-7 items-center justify-center rounded-lg bg-ink text-white">
                    <ArrowRight className="size-3.5" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Turns "[1]" markers into small citation pills. */
function renderCitations(text) {
  return text.split(/(\[\d\])/).map((part, i) => (/^\[\d\]$/.test(part) ? <Cite key={i} n={part[1]} /> : part));
}

function Cite({ n }) {
  return (
    <span className="mx-0.5 inline-flex size-[18px] -translate-y-px items-center justify-center rounded-md bg-indigo-50 text-[10.5px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
      {n}
    </span>
  );
}

/* ============================================================= Marquee */
function StackMarquee() {
  const row = [...STACK, ...STACK];
  return (
    <section className="border-b border-slate-200/70 bg-white py-10" aria-label="Technology">
      <p className="text-center text-xs font-medium uppercase tracking-[0.18em] text-slate-400">
        Built on a modern AI stack
      </p>
      <div className="mask-fade-x mt-6 overflow-hidden">
        <ul className="flex w-max animate-marquee gap-3 hover:[animation-play-state:paused]">
          {row.map((t, i) => (
            <li
              key={i}
              aria-hidden={i >= STACK.length}
              className="flex items-center gap-2 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50/60 px-4 py-2 text-sm text-slate-600"
            >
              <span className="size-1.5 rounded-full bg-indigo-400" /> {t}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ============================================================ Statement */
function Statement() {
  const stats = [
    { value: 6, suffix: '', label: 'ways to learn from one PDF' },
    { value: 300, suffix: '', label: 'pages per document' },
    { value: 100, suffix: '%', label: 'of grounded answers cite a page' },
  ];
  return (
    <section className="relative overflow-hidden bg-white py-24 sm:py-32">
      <div aria-hidden className="bg-grid-light absolute inset-0" />
      <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6">
        <Reveal as="p" className="text-xs font-medium uppercase tracking-[0.18em] text-indigo-600">
          Why DevMentor
        </Reveal>
        <Reveal
          as="h2"
          delay={80}
          className="mt-5 text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] text-slate-900 sm:text-5xl lg:text-[58px]"
        >
          Generic chatbots guess.
          <br />
          DevMentor{' '}
          <span className="relative inline-block">
            <span className="font-display-accent text-accent pr-1 text-[1.1em]">reads</span>
            <Circled className="absolute -inset-x-4 -inset-y-2 h-[calc(100%+16px)] w-[calc(100%+32px)] text-indigo-500" />
          </span>{' '}
          your docs first.
        </Reveal>
        <Reveal as="p" delay={160} className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-500">
          Every answer is built from passages retrieved from your own material, and shows you exactly where each claim
          came from. When your documents don’t cover something, it tells you.
        </Reveal>

        <div className="mx-auto mt-16 grid max-w-4xl gap-px overflow-hidden rounded-3xl border border-slate-200 bg-slate-200 sm:grid-cols-3">
          {stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 100} className="bg-white px-6 py-8">
              <p className="text-5xl font-semibold tracking-[-0.04em] text-slate-900">
                <CountUp to={s.value} suffix={s.suffix} />
              </p>
              <p className="mt-2 text-sm text-slate-500">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================= Features */
function SectionHeading({ eyebrow, title, text, dark, align = 'center' }) {
  return (
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center')}>
      <Reveal
        as="p"
        className={cn(
          'inline-flex items-center gap-3 text-xs font-medium uppercase tracking-[0.18em]',
          dark ? 'text-amber-200' : 'text-indigo-700',
        )}
      >
        <span className="h-px w-8 bg-current opacity-50" />
        {eyebrow}
      </Reveal>
      <Reveal
        as="h2"
        delay={80}
        className={cn(
          'mt-4 text-[32px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[44px]',
          dark ? 'text-white' : 'text-slate-900',
        )}
      >
        {title}
      </Reveal>
      {text && (
        <Reveal
          as="p"
          delay={160}
          className={cn('mt-4 text-[17px] leading-relaxed', dark ? 'text-slate-400' : 'text-slate-500')}
        >
          {text}
        </Reveal>
      )}
    </div>
  );
}

function BentoCard({ className, icon: Icon, title, text, children, delay = 0 }) {
  return (
    <Reveal delay={delay} className={cn('h-full', className)}>
      <div
        onMouseMove={spotlight}
        className="spotlight group flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft transition-all duration-500 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lift"
      >
        <div className="relative flex-1 overflow-hidden border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white p-5">
          {children}
        </div>
        <div className="p-6">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 transition-colors duration-300 group-hover:bg-indigo-600 group-hover:text-white">
              <Icon className="size-4" />
            </span>
            <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-slate-900">{title}</h3>
          </div>
          <p className="mt-2.5 text-[14.5px] leading-relaxed text-slate-500">{text}</p>
        </div>
      </div>
    </Reveal>
  );
}

const TASK_TINTS = [
  'bg-sky-50 text-sky-800',
  'bg-violet-50 text-violet-800',
  'bg-amber-50 text-amber-800',
  'bg-emerald-50 text-emerald-800',
  'bg-rose-50 text-rose-800',
];

function Features() {
  return (
    <section id="features" className="scroll-mt-20 bg-slate-50/70 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Features"
          title={
            <>
              Six ways to learn it, <span className="font-display-accent text-accent pr-1 text-[1.1em]">for real.</span>
            </>
          }
          text="Reading docs is slow and generic chatbots make things up. DevMentor sits in between: fast answers, always grounded in your material."
        />
        <div className="mt-5 flex justify-center">
          <HandNote rotate={-2}>psst — hover the cards, they do things</HandNote>
        </div>

        <div className="mt-16 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <BentoCard
            className="lg:col-span-2"
            icon={MessageSquare}
            title="Chat with citations"
            text="Ask anything about your PDFs. Answers stream in live and cite the exact document and page."
          >
            <div className="space-y-3">
              <div className="ml-auto w-fit rounded-2xl rounded-br-md bg-indigo-600 px-3.5 py-2 text-[13px] text-white">
                What does <code className="font-mono">useEffect</code> cleanup do?
              </div>
              <div className="w-[92%] rounded-2xl rounded-tl-md bg-white p-3.5 text-[13px] leading-relaxed text-slate-600 shadow-soft ring-1 ring-slate-200/80">
                It runs before the effect re-runs and when the component unmounts
                <Cite n={1} />, so subscriptions and timers don’t leak
                <Cite n={2} />.
                <div className="mt-2.5 flex flex-wrap gap-1.5 opacity-80 transition-opacity group-hover:opacity-100">
                  <span className="rounded-md bg-slate-50 px-2 py-0.5 text-[11px] ring-1 ring-slate-200">
                    react-docs · p. 118
                  </span>
                  <span className="rounded-md bg-slate-50 px-2 py-0.5 text-[11px] ring-1 ring-slate-200">
                    react-docs · p. 121
                  </span>
                </div>
              </div>
            </div>
          </BentoCard>

          <BentoCard
            icon={SearchX}
            title="Honest when it doesn’t know"
            text="If your material doesn’t cover a question, DevMentor says so instead of inventing an answer."
            delay={80}
          >
            <div className="flex h-full flex-col items-center justify-center gap-3 py-4">
              <div className="flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-[12px] font-medium text-amber-800 ring-1 ring-amber-200">
                <Search className="size-3.5" /> 0 matching passages
              </div>
              <div className="w-full rounded-2xl bg-white p-3.5 text-[13px] text-slate-600 shadow-soft ring-1 ring-slate-200/80 transition-transform duration-500 group-hover:-translate-y-1">
                I couldn’t find this in your documents. Want a general answer, clearly labelled?
              </div>
            </div>
          </BentoCard>

          <BentoCard
            icon={Layers}
            title="Flashcards that come back"
            text="Generate a deck from any document and review it on a spaced-repetition schedule."
          >
            <div className="flex h-full items-center justify-center py-4 [perspective:1000px]">
              <div className="relative h-32 w-52">
                <div className="absolute inset-0 translate-x-3 translate-y-3 rotate-6 rounded-2xl bg-indigo-100 transition-transform duration-500 group-hover:translate-x-5 group-hover:rotate-12" />
                <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 rotate-3 rounded-2xl bg-indigo-200 transition-transform duration-500 group-hover:rotate-6" />
                <div className="relative h-full w-full transition-transform duration-700 [transform-style:preserve-3d] group-hover:[transform:rotateY(180deg)]">
                  <div className="absolute inset-0 flex flex-col justify-between rounded-2xl bg-white p-4 shadow-lift ring-1 ring-slate-200 [backface-visibility:hidden]">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Question</span>
                    <p className="text-[13px] font-medium text-slate-800">What is a goroutine?</p>
                    <span className="text-[10px] text-slate-400">Hover to flip</span>
                  </div>
                  <div className="absolute inset-0 flex flex-col justify-between rounded-2xl bg-indigo-600 p-4 text-white shadow-lift [backface-visibility:hidden] [transform:rotateY(180deg)]">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-indigo-200">Answer</span>
                    <p className="text-[13px]">A lightweight thread managed by the Go runtime.</p>
                    <span className="text-[10px] text-indigo-200">Next review: in 3 days</span>
                  </div>
                </div>
              </div>
            </div>
          </BentoCard>

          <BentoCard
            icon={BrainCircuit}
            title="Quizzes on real code"
            text="Concept checks and “what does this print?” questions, scored with explanations."
            delay={80}
          >
            <div className="space-y-2 py-1">
              <pre className="rounded-xl bg-ink px-3 py-2 font-mono text-[11.5px] text-slate-300">
                console.log(<span className="text-amber-300">typeof</span> <span className="text-sky-300">null</span>)
              </pre>
              {['"null"', '"object"', '"undefined"'].map((o, i) => (
                <div
                  key={o}
                  className={cn(
                    'flex items-center justify-between rounded-xl bg-white px-3 py-2 font-mono text-[12px] ring-1 ring-slate-200 transition-all duration-500',
                    i === 1
                      ? 'text-slate-700 group-hover:bg-emerald-50 group-hover:text-emerald-800 group-hover:ring-emerald-300'
                      : 'text-slate-500',
                  )}
                >
                  {o}
                  {i === 1 && (
                    <Check className="size-3.5 text-emerald-600 opacity-0 transition-opacity group-hover:opacity-100" />
                  )}
                </div>
              ))}
            </div>
          </BentoCard>

          <BentoCard
            icon={Mic}
            title="Voice mode"
            text="Ask out loud and hear a short spoken answer, grounded in your notes."
            delay={160}
          >
            <div className="flex h-full flex-col items-center justify-center gap-4 py-4">
              <span className="relative flex size-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-[0_10px_30px_-8px_rgb(200_80_40/0.45)]">
                <span className="absolute inset-0 animate-ping rounded-full bg-indigo-400/40 [animation-duration:2s]" />
                <Mic className="relative size-5" />
              </span>
              <div className="flex h-10 w-full max-w-[200px] items-center gap-[3px]">
                {Array.from({ length: 28 }).map((_, i) => (
                  <span
                    key={i}
                    className="flex-1 origin-center animate-wave rounded-full bg-indigo-400/70"
                    style={{ animationDelay: `${(i % 7) * 0.11}s`, height: `${25 + ((i * 53) % 75)}%` }}
                  />
                ))}
              </div>
            </div>
          </BentoCard>

          <BentoCard
            className="md:col-span-2 lg:col-span-3"
            icon={CalendarCheck}
            title="A study-plan agent that does the scheduling"
            text="Tell it your goal and deadline. It checks your library and calendar with real tools, then writes a dated roadmap you can edit."
          >
            <div className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
              <div className="space-y-2">
                {[
                  ['list_documents', '3 documents found'],
                  ['get_schedule', 'Free after 6pm'],
                  ['create_study_task', '5 tasks created'],
                ].map(([tool, result], i) => (
                  <div
                    key={tool}
                    className="flex items-center gap-2.5 rounded-xl bg-white px-3 py-2 text-[12px] shadow-soft ring-1 ring-slate-200/80 transition-transform duration-500 group-hover:translate-x-1"
                    style={{ transitionDelay: `${i * 70}ms` }}
                  >
                    <Zap className="size-3.5 shrink-0 text-indigo-500" />
                    <code className="font-mono text-slate-800">{tool}</code>
                    <span className="ml-auto truncate text-slate-400">{result}</span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d, i) => (
                  <div key={d} className="rounded-xl bg-white p-1.5 shadow-soft ring-1 ring-slate-200/80 sm:p-2">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">{d}</p>
                    <div
                      className={cn(
                        'mt-2 rounded-lg px-1.5 py-1.5 text-[10.5px] font-medium leading-tight',
                        TASK_TINTS[i],
                      )}
                    >
                      {['Read', 'Practice', 'Quiz', 'Build', 'Review'][i]}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </BentoCard>
        </div>
      </div>
    </section>
  );
}

/* ======================================================= How RAG works */
const RAG_STEPS = [
  {
    icon: Upload,
    title: 'Upload',
    text: 'Add a PDF: official docs, a book chapter, your course notes.',
    code: <>react-docs.pdf · 214 pages</>,
  },
  {
    icon: FileText,
    title: 'Chunk & embed',
    text: 'Text is split into overlapping passages, each tagged with its page, then turned into vectors.',
    code: (
      <>
        p.118 → [<span className="text-sky-300">0.12</span>, <span className="text-sky-300">-0.04</span>, …]
      </>
    ),
  },
  {
    icon: Database,
    title: 'Retrieve',
    text: 'Your question is matched by meaning and keywords to find the most relevant passages.',
    code: (
      <>
        top-k=6 · score <span className="text-amber-200">0.87</span>
      </>
    ),
  },
  {
    icon: Sparkles,
    title: 'Answer & cite',
    text: 'The model answers only from those passages and cites each one, so you can check the source.',
    code: (
      <>
        “…on unmount <span className="text-indigo-300">[1]</span>”
      </>
    ),
  },
];

function HowRagWorks() {
  const [lineRef, lineIn] = useInView({ threshold: 0.3 });
  return (
    <section
      id="how-rag-works"
      className="noise relative isolate scroll-mt-20 overflow-hidden bg-ink py-24 text-white sm:py-32"
    >
      <Aurora className="opacity-60" />
      <div aria-hidden className="bg-grid absolute inset-0" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          dark
          eyebrow="How RAG works"
          title={
            <>
              Retrieval first, <span className="font-display-accent text-accent-light pr-1 text-[1.1em]">then</span> the
              answer.
            </>
          }
          text="Retrieval-augmented generation is why you can trust what DevMentor says: it reads the right pages of your documents before writing a single word."
        />

        <div ref={lineRef} className="relative mt-16 lg:mt-24">
          <div
            aria-hidden
            data-in={lineIn}
            className="draw-x absolute left-6 right-6 -top-8 hidden h-px bg-gradient-to-r from-indigo-400/0 via-indigo-300/70 to-amber-200/0 lg:block"
          />
          <ol className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {RAG_STEPS.map(({ icon: Icon, title, text, code }, i) => (
              <Reveal as="li" key={title} delay={i * 120} className="relative">
                <span
                  aria-hidden
                  className="absolute -top-[37px] left-6 hidden size-2.5 rounded-full bg-amber-200 shadow-[0_0_14px_2px_rgb(243_210_122/0.6)] ring-4 ring-ink lg:block"
                />
                <div
                  onMouseMove={spotlight}
                  style={{ '--spot': 'rgb(240 160 110 / 0.14)' }}
                  className="spotlight glass-dark group h-full rounded-3xl p-6 transition-transform duration-500 hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="relative flex size-14 items-center justify-center rounded-2xl bg-gradient-to-b from-white/15 to-white/5 ring-1 ring-white/15 transition-transform duration-500 group-hover:scale-105">
                      <Icon className="size-5 text-white" />
                    </span>
                    <span className="font-mono text-xs text-slate-500">0{i + 1}</span>
                  </div>
                  <h3 className="mt-6 text-lg font-semibold tracking-[-0.015em]">{title}</h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-slate-400">{text}</p>
                  <div className="mt-5 rounded-xl bg-black/30 px-3 py-2 font-mono text-[11.5px] text-slate-300 ring-1 ring-white/5">
                    {code}
                  </div>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* =========================================================== Get started */
const STEPS = [
  { title: 'Create a free account', text: 'Sign up with your email. Your library and progress stay private to you.' },
  { title: 'Upload your material', text: 'Drop in a text-based PDF. It is ready to use in a few seconds.' },
  { title: 'Ask, practise, review', text: 'Chat with it, generate flashcards and quizzes, or switch to voice.' },
  { title: 'Follow your roadmap', text: 'Let the agent schedule study tasks, then track them on your dashboard.' },
];

function GetStarted({ signedIn }) {
  return (
    <section id="get-started" className="scroll-mt-20 bg-white py-24 sm:py-32">
      <div className="mx-auto grid max-w-6xl gap-14 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            align="left"
            eyebrow="Get started"
            title="From PDF to study plan in four steps."
            text="No setup and no prompts to learn. Upload what you are studying and start asking."
          />
          <Reveal delay={240} className="mt-8">
            <Link to={signedIn ? '/dashboard' : '/register'}>
              <Button variant="dark" size="lg" className="rounded-2xl">
                {signedIn ? 'Open dashboard' : 'Create your account'} <ArrowRight />
              </Button>
            </Link>
          </Reveal>
          <Reveal delay={320} className="mt-6 hidden lg:block">
            <HandNote rotate={-3}>step 4 is the fun part — the agent writes the plan</HandNote>
          </Reveal>
        </div>
        <ol className="relative space-y-4">
          <span
            aria-hidden
            className="absolute bottom-8 left-[39px] top-8 w-px bg-gradient-to-b from-indigo-300 via-slate-200 to-transparent"
          />
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 90}>
              <div className="group relative flex gap-5 rounded-3xl border border-transparent p-3 transition-all duration-300 hover:border-slate-200 hover:bg-slate-50/80">
                <span className="relative z-10 flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white font-mono text-sm font-medium text-indigo-600 shadow-soft ring-1 ring-slate-200 transition-all duration-300 group-hover:bg-indigo-600 group-hover:text-white group-hover:ring-indigo-600">
                  0{i + 1}
                </span>
                <div className="pt-2">
                  <h3 className="text-lg font-semibold tracking-[-0.015em] text-slate-900">{s.title}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-slate-500">{s.text}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ============================================================ Use cases */
const USE_CASES = [
  {
    icon: GraduationCap,
    title: 'Learning a new stack',
    text: 'Turn the official docs of a framework into a tutor that answers with page references.',
    tint: 'from-indigo-400/25',
  },
  {
    icon: Briefcase,
    title: 'Interview preparation',
    text: 'Drill concepts with quizzes and flashcards, and let the agent plan the weeks before the interview.',
    tint: 'from-amber-400/30',
  },
  {
    icon: Building2,
    title: 'Team onboarding',
    text: 'New developers learn internal guides and runbooks faster, with answers that point to the source.',
    tint: 'from-emerald-500/20',
  },
  {
    icon: Users,
    title: 'Courses & bootcamps',
    text: 'Students study from the course’s own notes instead of generic answers from the internet.',
    tint: 'from-rose-400/20',
  },
];

const POTENTIAL = [
  ['Shared team libraries', 'Roles and permissions for organisations'],
  ['More sources', 'Markdown, web pages and code repositories'],
  ['Progress analytics', 'Insights for mentors and instructors'],
  ['Integrations', 'Slack, VS Code and learning platforms'],
];

function UseCases() {
  return (
    <section id="use-cases" className="scroll-mt-20 bg-slate-50/70 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Use cases & potential"
          title="Built for how developers actually learn."
          text="Anywhere knowledge lives in documents, a grounded AI tutor saves hours."
        />
        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {USE_CASES.map(({ icon: Icon, title, text, tint }, i) => (
            <Reveal key={title} delay={i * 90}>
              <div
                onMouseMove={spotlight}
                className="spotlight group relative h-full overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-lift"
              >
                <div
                  aria-hidden
                  className={cn(
                    'absolute -right-10 -top-10 size-40 rounded-full bg-gradient-to-br to-transparent blur-2xl transition-transform duration-700 group-hover:scale-150',
                    tint,
                  )}
                />
                <span className="relative flex size-11 items-center justify-center rounded-xl bg-slate-900 text-white shadow-lift transition-transform duration-500 group-hover:-rotate-6">
                  <Icon className="size-5" />
                </span>
                <h3 className="relative mt-6 text-[17px] font-semibold tracking-[-0.015em]">{title}</h3>
                <p className="relative mt-2 text-[14.5px] leading-relaxed text-slate-500">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-5">
          <div className="noise relative overflow-hidden rounded-3xl bg-ink p-7 text-white sm:p-10">
            <div aria-hidden className="absolute -right-20 -top-32 size-96 rounded-full bg-indigo-500/25 blur-3xl" />
            <div className="relative grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
              <div>
                <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-amber-200">
                  <Cpu className="size-3.5" /> Roadmap
                </p>
                <h3 className="mt-3 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">Where it can go next</h3>
                <p className="mt-2 text-slate-400">
                  The architecture is ready to grow from a personal tutor into a team learning platform.
                </p>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {POTENTIAL.map(([t, d]) => (
                  <li
                    key={t}
                    className="rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10 transition-colors hover:bg-white/[0.08]"
                  >
                    <p className="flex items-center gap-2 font-medium">
                      <Check className="size-4 text-amber-200" /> {t}
                    </p>
                    <p className="mt-1 pl-6 text-sm text-slate-400">{d}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ================================================================== FAQ */
const FAQ = [
  {
    q: 'What is RAG?',
    a: 'Retrieval-augmented generation. Instead of answering from memory, the AI first retrieves the most relevant passages from your documents, then writes an answer based only on them, with citations.',
  },
  {
    q: 'Which files can I upload?',
    a: 'Text-based PDFs up to 15 MB and 300 pages. Scanned PDFs (images of text) are not supported yet.',
  },
  {
    q: 'Can other users see my documents?',
    a: 'No. Every document, chat, deck, quiz and task is tied to your account, and the server checks ownership on every request.',
  },
  {
    q: 'What happens if the answer isn’t in my documents?',
    a: 'DevMentor tells you it couldn’t find it in your material. If it adds general knowledge, it labels it clearly as not coming from your documents.',
  },
  {
    q: 'Does it work on my phone?',
    a: 'Yes. The whole app is responsive, and voice mode works in modern mobile browsers that allow microphone access.',
  },
];

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="scroll-mt-20 bg-white py-24 sm:py-32">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div>
          <SectionHeading align="left" eyebrow="FAQ" title="Questions, answered." />
          <Reveal as="p" delay={160} className="mt-4 max-w-sm text-[15px] leading-relaxed text-slate-500">
            Anything else? The fastest way to see what DevMentor can do is to upload a PDF and ask it.
          </Reveal>
        </div>
        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {FAQ.map(({ q, a }, i) => {
            const isOpen = open === i;
            return (
              <Reveal key={q} delay={i * 60}>
                <button
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-${i}`}
                  className="group flex w-full cursor-pointer items-center justify-between gap-6 py-5 text-left"
                >
                  <span className="text-[16.5px] font-medium tracking-[-0.01em] text-slate-900 transition-colors group-hover:text-indigo-700">
                    {q}
                  </span>
                  <span
                    className={cn(
                      'flex size-8 shrink-0 items-center justify-center rounded-full ring-1 transition-all duration-300',
                      isOpen
                        ? 'rotate-180 bg-slate-900 text-white ring-slate-900'
                        : 'text-slate-500 ring-slate-200 group-hover:ring-slate-300',
                    )}
                  >
                    <ChevronDown className="size-4" />
                  </span>
                </button>
                <div
                  id={`faq-${i}`}
                  className={cn(
                    'grid transition-[grid-template-rows,opacity] duration-500 ease-[var(--ease-out-expo)]',
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="pb-5 pr-12 text-[15px] leading-relaxed text-slate-500">{a}</p>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ================================================================== CTA */
const CTA_WORDS = ['Read', 'Ask', 'Practise', 'Remember', 'Build', 'Repeat'];

function CallToAction({ signedIn }) {
  const row = [...CTA_WORDS, ...CTA_WORDS, ...CTA_WORDS, ...CTA_WORDS];
  return (
    <section className="noise relative isolate flex min-h-svh flex-col overflow-hidden bg-indigo-600 text-white">
      <div
        aria-hidden
        className="absolute inset-0 opacity-50 [background-image:radial-gradient(rgb(255_255_255/0.18)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_70%_70%_at_70%_40%,#000,transparent)]"
      />
      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-24 sm:px-6 sm:py-32">
        <Reveal>
          <HandNote rotate={-3} className="text-[26px] text-amber-100">
            okay, one last thing —
          </HandNote>
        </Reveal>
        <Reveal
          as="h2"
          delay={100}
          className="mt-6 max-w-5xl text-[46px] font-semibold leading-[0.95] tracking-[-0.05em] sm:text-[84px] lg:text-[118px]"
        >
          {signedIn ? (
            <>
              Your notes
              <br /> are{' '}
              <span className="relative inline-block">
                <span className="font-display-accent pr-2 tracking-normal">waiting.</span>
                <Squiggle className="absolute -bottom-2 left-0 h-4 w-full text-amber-200" delay={700} />
              </span>
            </>
          ) : (
            <>
              Stop <span className="whitespace-nowrap">re-reading.</span>
              <br /> Start{' '}
              <span className="relative inline-block">
                <span className="font-display-accent pr-2 tracking-normal">understanding.</span>
                <Squiggle className="absolute -bottom-2 left-0 h-4 w-full text-amber-200" delay={700} />
              </span>
            </>
          )}
        </Reveal>

        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <Reveal as="p" delay={200} className="max-w-md text-lg leading-relaxed text-indigo-50">
            {signedIn
              ? 'Your library, decks, quizzes and study plan are right where you left them.'
              : 'Create a free account, upload one PDF and ask your first question. If it can’t find the answer in your notes, it will tell you.'}
          </Reveal>
          <Reveal delay={300} className="relative flex flex-col gap-3 sm:flex-row">
            <Link to={signedIn ? '/dashboard' : '/register'} className="w-full sm:w-auto">
              <Button variant="light" size="xl" className="w-full sm:w-auto">
                {signedIn ? 'Open dashboard' : 'Get started free'} <ArrowRight />
              </Button>
            </Link>
            {!signedIn && (
              <Link to="/login" className="w-full sm:w-auto">
                <Button
                  size="xl"
                  className="w-full border border-white/40 bg-transparent text-white shadow-none hover:bg-white/10 sm:w-auto"
                >
                  I have an account
                </Button>
              </Link>
            )}
            <div className="absolute -top-16 left-6 hidden items-end gap-1 sm:flex">
              <HandNote rotate={-4} className="text-amber-100">
                about a minute, start to finish
              </HandNote>
              <DoodleArrow className="mb-[-26px] h-10 w-12 text-amber-100" delay={1400} />
            </div>
          </Reveal>
        </div>
      </div>

      <div className="relative border-t border-white/20 py-6" aria-hidden>
        <div className="mask-fade-x overflow-hidden">
          <ul className="flex w-max animate-marquee items-center gap-10 [animation-duration:55s]">
            {row.map((w, i) => (
              <li key={i} className="flex items-center gap-10 whitespace-nowrap">
                <span
                  className={cn(
                    'text-5xl tracking-tight sm:text-6xl',
                    i % 2 ? 'font-display-accent text-amber-100' : 'font-semibold text-white/90',
                  )}
                >
                  {w}
                </span>
                <span className="size-2 rounded-full bg-white/40" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
