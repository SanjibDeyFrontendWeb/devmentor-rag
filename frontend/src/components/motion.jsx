/**
 * Small motion toolkit, no animation library needed.
 * Everything respects prefers-reduced-motion (see index.css).
 */
import { createElement, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** True once the element has scrolled into view (fires once). */
export function useInView({ threshold = 0.15, rootMargin = '0px 0px -8% 0px' } = {}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduceMotion() || !('IntersectionObserver' in window)) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold, rootMargin]);
  return [ref, inView];
}

/** Fades, lifts and un-blurs its children when scrolled into view. */
export function Reveal({ as = 'div', delay = 0, y, scale, className, style, children, ...rest }) {
  const [ref, inView] = useInView();
  return createElement(
    as,
    {
      ref,
      'data-in': inView,
      className: cn('reveal', className),
      style: {
        '--d': `${delay}ms`,
        ...(y !== undefined && { '--reveal-y': `${y}px` }),
        ...(scale !== undefined && { '--reveal-scale': scale }),
        ...style,
      },
      ...rest,
    },
    children,
  );
}

/** Counts up to `to` when visible. Non-numeric values are rendered as-is. */
export function CountUp({ to, duration = 1400, suffix = '', className }) {
  const [ref, inView] = useInView({ threshold: 0.6 });
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduceMotion()) return setValue(to);
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setValue(Math.round(to * (1 - Math.pow(1 - t, 4))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration]);
  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {value}
      {suffix}
    </span>
  );
}

/** onMouseMove handler for `.spotlight` elements: feeds the cursor position to CSS. */
export function spotlight(e) {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty('--x', `${e.clientX - r.left}px`);
  el.style.setProperty('--y', `${e.clientY - r.top}px`);
}

/** Types `text` out character by character once `start` is true. */
export function useTypewriter(text, { start = true, speed = 18, delay = 0 } = {}) {
  const [out, setOut] = useState('');
  useEffect(() => {
    if (!start) return;
    if (reduceMotion()) return setOut(text);
    let i = 0;
    let timer;
    const step = () => {
      i += 1 + Math.floor(Math.random() * 2);
      setOut(text.slice(0, i));
      if (i < text.length) timer = setTimeout(step, speed);
    };
    timer = setTimeout(step, delay);
    return () => clearTimeout(timer);
  }, [text, start, speed, delay]);
  return out;
}

/** True once the page has scrolled past `offset` px. */
export function useScrolled(offset = 8) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > offset);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [offset]);
  return scrolled;
}

/** Soft, warm light for dark surfaces: a lamp in the corner, not a neon glow. */
export function Aurora({ className }) {
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      <div className="absolute -right-[20%] -top-[40%] size-[52rem] animate-aurora rounded-full bg-[radial-gradient(circle,rgb(224_110_60/0.22),transparent_62%)] blur-3xl [animation-duration:30s]" />
      <div className="absolute -bottom-[45%] -left-[15%] size-[44rem] rounded-full bg-[radial-gradient(circle,rgb(243_210_122/0.08),transparent_60%)] blur-3xl" />
    </div>
  );
}
