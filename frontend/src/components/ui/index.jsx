/**
 * shadcn/ui-style primitives: small, composable, Tailwind + cva.
 * Kept in one file because each is only a few lines.
 */
import { cva } from 'class-variance-authority';
import { AlertTriangle, Loader2, RotateCw, X } from 'lucide-react';
import { forwardRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';
/* ------------------------------------------------------------ Button */
const buttonVariants = cva(
  'relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium tracking-[-0.01em] transition-[background-color,box-shadow,transform,color,border-color] duration-200 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer select-none',
  {
    variants: {
      variant: {
        default:
          'bg-indigo-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_1px_2px_rgb(80_30_10/0.25)] hover:bg-indigo-700',
        secondary: 'bg-slate-100 text-slate-900 hover:bg-slate-200/80',
        outline: 'border border-slate-200 bg-white text-slate-900 shadow-soft hover:border-slate-300 hover:bg-slate-50',
        ghost: 'text-slate-700 hover:bg-slate-100 hover:text-slate-900',
        destructive: 'bg-red-600 text-white shadow-soft hover:bg-red-700',
        success: 'bg-emerald-600 text-white shadow-soft hover:bg-emerald-700',
        dark: 'bg-ink text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.1),0_1px_2px_rgb(0_0_0/0.2)] hover:bg-slate-800',
        glass: 'glass-dark text-white hover:bg-white/10',
        light: 'bg-slate-50 text-ink shadow-[0_1px_2px_rgb(0_0_0/0.15)] hover:bg-white',
        link: 'text-indigo-600 underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4',
        sm: 'h-8 rounded-lg px-3 text-xs',
        lg: 'h-12 px-6 text-[15px]',
        xl: 'h-14 px-7 text-base',
        icon: 'size-9',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);
export const Button = forwardRef(({ className, variant, size, loading, disabled, children, ...props }, ref) => (
  <button
    ref={ref}
    className={cn(buttonVariants({ variant, size }), className)}
    disabled={disabled || loading}
    {...props}
  >
    {loading && <Loader2 className="animate-spin" />}
    {children}
  </button>
));
Button.displayName = 'Button';
/* -------------------------------------------------------------- Card */
export const Card = ({ className, ...p }) => (
  <div className={cn('rounded-2xl border border-slate-200/80 bg-white shadow-soft', className)} {...p} />
);
export const CardHeader = ({ className, ...p }) => (
  <div className={cn('flex flex-col gap-1 p-5 pb-3 sm:p-6 sm:pb-3', className)} {...p} />
);
export const CardTitle = ({ className, ...p }) => (
  <h3 className={cn('font-semibold leading-tight tracking-[-0.01em] text-slate-900', className)} {...p} />
);
export const CardDescription = ({ className, ...p }) => (
  <p className={cn('text-sm text-slate-500', className)} {...p} />
);
export const CardContent = ({ className, ...p }) => <div className={cn('p-5 pt-0 sm:p-6 sm:pt-0', className)} {...p} />;
/* ------------------------------------------------------------- Forms */
const fieldClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-soft transition-[border-color,box-shadow] duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/12 disabled:opacity-50 aria-[invalid=true]:border-red-300 aria-[invalid=true]:ring-red-500/10';
export const Input = forwardRef(({ className, ...p }, ref) => (
  <input ref={ref} className={cn(fieldClass, 'h-11', className)} {...p} />
));
Input.displayName = 'Input';
export const Textarea = forwardRef(({ className, ...p }, ref) => (
  <textarea ref={ref} className={cn(fieldClass, 'py-2.5', className)} {...p} />
));
Textarea.displayName = 'Textarea';
export const Select = forwardRef(({ className, ...p }, ref) => (
  <select ref={ref} className={cn(fieldClass, 'h-11 cursor-pointer pr-8', className)} {...p} />
));
Select.displayName = 'Select';
export const Label = ({ className, ...p }) => (
  <label className={cn('text-[13px] font-medium text-slate-700', className)} {...p} />
);
export function Field({ label, htmlFor, error, hint, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? (
        <p className="text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}
/* ------------------------------------------------------------- Badge */
const badgeVariants = cva('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', {
  variants: {
    variant: {
      default: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200/80',
      secondary: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200/70',
      success: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80',
      warning: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/80',
      danger: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/80',
    },
  },
  defaultVariants: { variant: 'default' },
});
export const Badge = ({ className, variant, ...p }) => (
  <span className={cn(badgeVariants({ variant }), className)} {...p} />
);
/* ------------------------------------------------- Loading / empty / error */
export const Skeleton = ({ className, ...p }) => (
  <div className={cn('animate-pulse rounded-xl bg-slate-200/60', className)} {...p} />
);
export function SkeletonList({ rows = 3, className }) {
  return (
    <div className={cn('space-y-3', className)} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full" />
      ))}
    </div>
  );
}
export const Spinner = ({ className }) => (
  <Loader2 className={cn('size-4 animate-spin text-slate-400', className)} aria-label="Loading" />
);
export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center">
      <div
        aria-hidden
        className="bg-dots pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_50%_60%_at_50%_30%,#000,transparent)]"
      />
      <div className="relative mb-5 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-b from-white to-indigo-50 text-indigo-600 shadow-lift ring-1 ring-indigo-100 [&_svg]:size-6">
        {icon}
      </div>
      <h3 className="relative text-[17px] font-semibold tracking-[-0.01em] text-slate-900">{title}</h3>
      {description && <p className="relative mt-1.5 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="relative mt-6">{action}</div>}
    </div>
  );
}
export function ErrorState({ message, onRetry, className }) {
  return (
    <div
      role="alert"
      className={cn(
        'flex animate-scale-in items-start gap-3 rounded-xl border border-red-200/80 bg-red-50/80 p-3.5 text-sm text-red-800',
        className,
      )}
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1 break-words">{message}</div>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          <RotateCw /> Retry
        </Button>
      )}
    </div>
  );
}
export function Progress({ value, className }) {
  return (
    <div
      className={cn(
        'h-2 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-inset ring-slate-200/60',
        className,
      )}
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full bg-indigo-600 transition-all duration-700 ease-out"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}
/* ------------------------------------------------------------ Dialog */
export function Dialog({ open, onClose, title, description, children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  // Portal to <body>: Page's entry animation creates a containing block, which would clip a fixed backdrop.
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex animate-fade-in items-end justify-center bg-slate-950/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[90vh] w-full animate-scale-in overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl ring-1 ring-slate-900/5 sm:max-w-lg sm:rounded-3xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.01em]">{title}</h2>
            {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X />
          </Button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
export function PageHeader({ title, description, actions, eyebrow }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-indigo-600">{eyebrow}</p>}
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.03em] text-slate-900 sm:text-3xl">
          {title}
        </h1>
        {description && <p className="mt-1.5 max-w-2xl text-[15px] text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
