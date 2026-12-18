/**
 * Hand-drawn marks: underlines, arrows and circles that "draw" themselves in.
 * Each path uses pathLength="1" so the .doodle animation works at any size.
 * Inside a <Reveal> they wait until the block scrolls into view.
 */
import { cn } from '@/lib/utils';

const stroke = { stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' };

export function Squiggle({ className, delay = 500 }) {
  return (
    <svg
      viewBox="0 0 220 16"
      preserveAspectRatio="none"
      aria-hidden
      className={cn('pointer-events-none', className)}
      style={{ '--dd': `${delay}ms` }}
    >
      <path
        pathLength="1"
        className="doodle"
        strokeWidth="3.2"
        d="M3 10c14-5 26-7 40-3s24 6 38 1 26-8 42-4 25 7 40 3 28-6 54-2"
        {...stroke}
      />
    </svg>
  );
}

/** A loose ring, as if circled with a pen. */
export function Circled({ className, delay = 600 }) {
  return (
    <svg
      viewBox="0 0 200 80"
      preserveAspectRatio="none"
      aria-hidden
      className={cn('pointer-events-none', className)}
      style={{ '--dd': `${delay}ms` }}
    >
      <path
        pathLength="1"
        className="doodle"
        strokeWidth="2.4"
        d="M150 10C110 0 40 4 16 24 -6 44 22 72 92 74c62 2 104-14 104-38 0-20-40-30-86-30"
        {...stroke}
      />
    </svg>
  );
}

/**
 * A curved arrow. `direction` is where the head points:
 * 'down-right' (default), 'down-left', 'up-left', 'up-right'.
 */
export function DoodleArrow({ className, direction = 'down-right', delay = 700 }) {
  const flip = {
    'down-right': '',
    'down-left': 'scale(-1,1)',
    'up-right': 'scale(1,-1)',
    'up-left': 'scale(-1,-1)',
  }[direction];
  return (
    <svg
      viewBox="0 0 90 70"
      aria-hidden
      className={cn('pointer-events-none', className)}
      style={{ '--dd': `${delay}ms` }}
    >
      <g transform={flip ? `translate(45 35) ${flip} translate(-45 -35)` : undefined}>
        <path pathLength="1" className="doodle" strokeWidth="2.4" d="M6 8c28-2 52 10 62 44" {...stroke} />
        <path
          pathLength="1"
          className="doodle"
          strokeWidth="2.4"
          style={{ '--dd': `${delay + 450}ms` }}
          d="M55 44l13 10 5-15"
          {...stroke}
        />
      </g>
    </svg>
  );
}

/** A short handwritten note, slightly rotated. */
export function HandNote({ children, className, rotate = -3 }) {
  return (
    <span
      className={cn('font-hand inline-block text-[22px] leading-[1.1] text-slate-600', className)}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      {children}
    </span>
  );
}
