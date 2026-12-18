import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';
import { Logo } from '@/components/layout/AppShell';
import { cn } from '@/lib/utils';

/** Copyright line, shared by the homepage footer and the auth pages. */
export function Copyright({ className }) {
  return (
    <p className={cn('text-xs text-slate-500', className)}>
      © {new Date().getFullYear()} DevMentor. All rights reserved.
    </p>
  );
}

const COLUMNS = [
  {
    title: 'Product',
    links: [
      ['Features', '/#features'],
      ['How it works', '/#how-rag-works'],
      ['Use cases', '/#use-cases'],
    ],
  },
  {
    title: 'Get started',
    links: [
      ['Create account', '/register', true],
      ['Sign in', '/login', true],
      ['FAQ', '/#faq'],
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-ink text-slate-400">
      <div className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 sm:pt-20">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link to="/" aria-label="DevMentor home" className="inline-block rounded-lg">
              <Logo className="text-white" />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed">
              An AI learning companion that answers from your own documents, with citations.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/[0.04] px-3 py-1.5 text-xs ring-1 ring-white/10">
              <span className="size-1.5 rounded-full bg-amber-200" /> Grounded answers, every time
            </div>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">{col.title}</p>
              <ul className="mt-4 space-y-3 text-sm">
                {col.links.map(([label, href, route]) => {
                  const cls = 'group inline-flex items-center gap-1 text-slate-300 transition-colors hover:text-white';
                  const inner = (
                    <>
                      {label}
                      <ArrowUpRight className="size-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                    </>
                  );
                  return (
                    <li key={label}>
                      {route ? (
                        <Link to={href} className={cls}>
                          {inner}
                        </Link>
                      ) : (
                        <a href={href} className={cls}>
                          {inner}
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-2 border-t border-white/10 py-6 sm:flex-row sm:items-center sm:justify-between">
          <Copyright className="text-slate-500" />
          <p className="font-hand text-lg text-slate-400">made for people who learn by building things ✶</p>
        </div>
      </div>
    </footer>
  );
}
