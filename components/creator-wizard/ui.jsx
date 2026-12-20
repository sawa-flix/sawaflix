'use client';

// Shared building blocks for the creator / organization onboarding flows.
// Everything is drawn with the app theme tokens (globals.css) so it follows light and dark mode
// and matches the rest of the dashboard (see dashboard/settings).

import React from 'react';
import { Check, Loader2, Paperclip, Upload, X } from 'lucide-react';

const cx = (...parts) => parts.filter(Boolean).join(' ');

/* ------------------------------------------------------------------ */
/* Page layout                                                         */
/* ------------------------------------------------------------------ */

export function OnboardingPage({ title, description, aside, children }) {
  return (
    <div className="@container min-h-full bg-[color:var(--background)] text-[color:var(--foreground)] pb-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 mb-8 border-b border-[color:var(--border)]">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{title}</h1>
            {description && (
              <p className="mt-1 text-sm text-[color:var(--muted-foreground)] max-w-2xl">{description}</p>
            )}
          </div>
          {aside && <div className="shrink-0">{aside}</div>}
        </header>
        {children}
      </div>
    </div>
  );
}

/** Vertical step list on desktop, compact progress on mobile. */
export function StepNav({ steps, currentStep }) {
  const current = steps.find((s) => s.id === currentStep);
  const progress = Math.round(((currentStep - 1) / Math.max(steps.length - 1, 1)) * 100);

  return (
    <>
      {/* Mobile */}
      <div className="@4xl:hidden mb-5">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-semibold">{current?.title}</span>
          <span className="text-xs text-[color:var(--muted-foreground)]">
            Step {currentStep} of {steps.length}
          </span>
        </div>
        <div className="mt-2 h-1 rounded-full bg-[color:var(--surface-hover)] overflow-hidden">
          <div
            className="h-full bg-[color:var(--primary)] transition-[width] duration-300"
            style={{ width: `${Math.max(progress, 4)}%` }}
          />
        </div>
      </div>

      {/* Desktop */}
      <nav aria-label="Application steps" className="hidden @4xl:block">
        <ol className="sticky top-24 space-y-1">
          {steps.map((step) => {
            const done = step.id < currentStep;
            const active = step.id === currentStep;
            return (
              <li
                key={step.id}
                aria-current={active ? 'step' : undefined}
                className={cx(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
                  active
                    ? 'bg-[color:var(--surface-elevated)] border border-[color:var(--border)] font-semibold text-[color:var(--foreground)]'
                    : 'border border-transparent',
                  !active && done && 'text-[color:var(--foreground-secondary)]',
                  !active && !done && 'text-[color:var(--muted-foreground)]'
                )}
              >
                <span
                  className={cx(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
                    active && 'bg-[color:var(--primary)] text-white',
                    done && 'bg-[color:var(--foreground)] text-[color:var(--background)]',
                    !active && !done && 'border border-[color:var(--border)] text-[color:var(--muted-foreground)]'
                  )}
                >
                  {done ? <Check size={13} strokeWidth={3} /> : step.id}
                </span>
                <span className="truncate">{step.title}</span>
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}

/** Two-column wizard shell: step list on the left, the active step card on the right. */
export function WizardShell({ steps, currentStep, children, footer }) {
  return (
    <div className="grid grid-cols-1 @4xl:grid-cols-[200px_minmax(0,1fr)] gap-6 @4xl:gap-10">
      <StepNav steps={steps} currentStep={currentStep} />
      <section className="min-w-0 rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-elevated)] shadow-[0_8px_20px_rgba(15,15,15,0.04)]">
        <div className="p-5 sm:p-8">{children}</div>
        {footer && (
          <div className="flex items-center justify-between gap-3 border-t border-[color:var(--border)] px-5 py-4 sm:px-8">
            {footer}
          </div>
        )}
      </section>
    </div>
  );
}

export function StepHeader({ title, description }) {
  return (
    <div className="mb-7">
      <h2 className="text-lg sm:text-xl font-bold tracking-tight">{title}</h2>
      {description && <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">{description}</p>}
    </div>
  );
}

export function SectionLabel({ children, className }) {
  return <h3 className={cx('text-sm font-semibold mb-3', className)}>{children}</h3>;
}

export function Divider() {
  return <hr className="my-8 border-[color:var(--border)]" />;
}

/* ------------------------------------------------------------------ */
/* Form controls                                                       */
/* ------------------------------------------------------------------ */

export function FieldError({ message, className }) {
  if (!message) return null;
  return (
    <p role="alert" className={cx('mt-1.5 text-xs text-[color:var(--danger-fg)]', className)}>
      {message}
    </p>
  );
}

export function Field({ label, htmlFor, required, optional, hint, error, className, children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline gap-1.5 text-sm font-medium text-[color:var(--foreground-secondary)]">
          {label}
          {required && <span className="text-[color:var(--primary)]" aria-hidden>*</span>}
          {optional && <span className="text-xs font-normal text-[color:var(--muted-foreground)]">Optional</span>}
        </label>
      )}
      {children}
      {error ? (
        <FieldError message={error} />
      ) : (
        hint && <p className="mt-1.5 text-xs text-[color:var(--muted-foreground)]">{hint}</p>
      )}
    </div>
  );
}

export const controlClass = (hasError) =>
  cx(
    'w-full rounded-xl border bg-[color:var(--input-bg)] px-3.5 text-sm text-[color:var(--foreground)]',
    'placeholder:text-[color:var(--muted-foreground)] outline-none transition-colors',
    'focus:ring-2 focus:ring-[color:var(--focus-ring)]',
    hasError
      ? 'border-[color:var(--danger-fg)]'
      : 'border-[color:var(--input-border)] hover:border-[color:var(--muted-foreground)] focus:border-[color:var(--muted-foreground-strong)]'
  );

export const TextInput = React.forwardRef(function TextInput({ error, className, ...props }, ref) {
  return <input ref={ref} aria-invalid={!!error || undefined} className={cx(controlClass(error), 'h-11', className)} {...props} />;
});

export function TextArea({ error, className, rows = 4, ...props }) {
  return (
    <textarea
      rows={rows}
      aria-invalid={!!error || undefined}
      className={cx(controlClass(error), 'py-2.5 resize-y min-h-[96px] leading-relaxed', className)}
      {...props}
    />
  );
}

export function SelectInput({ error, className, children, ...props }) {
  return (
    <div className="relative">
      <select
        aria-invalid={!!error || undefined}
        className={cx(controlClass(error), 'h-11 appearance-none pr-10 cursor-pointer', className)}
        {...props}
      >
        {children}
      </select>
      <svg
        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--muted-foreground)]"
        viewBox="0 0 20 20"
        fill="currentColor"
        aria-hidden
      >
        <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.25 4.39a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z" clipRule="evenodd" />
      </svg>
    </div>
  );
}

/** Large selectable option with a radio indicator. */
export function ChoiceCard({ selected, onClick, icon: Icon, title, description, error }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cx(
        'group flex w-full items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left transition-colors',
        selected
          ? 'border-[color:var(--foreground)] bg-[color:var(--surface-hover)]'
          : error
          ? 'border-[color:var(--danger-fg)] hover:bg-[color:var(--surface-hover)]'
          : 'border-[color:var(--border)] hover:border-[color:var(--input-border)] hover:bg-[color:var(--surface-hover)]'
      )}
    >
      {Icon && (
        <span
          className={cx(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
            selected
              ? 'bg-[color:var(--foreground)] text-[color:var(--background)]'
              : 'bg-[color:var(--background-secondary)] text-[color:var(--muted-foreground)] group-hover:text-[color:var(--foreground)]'
          )}
        >
          <Icon size={18} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-[color:var(--foreground)]">{title}</span>
        {description && <span className="mt-0.5 block text-xs text-[color:var(--muted-foreground)]">{description}</span>}
      </span>
      <span
        aria-hidden
        className={cx(
          'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border',
          selected ? 'border-[color:var(--foreground)]' : 'border-[color:var(--input-border)]'
        )}
      >
        {selected && <span className="h-2 w-2 rounded-full bg-[color:var(--foreground)]" />}
      </span>
    </button>
  );
}

/** Toggleable chip for multi-select lists. */
export function Chip({ selected, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors',
        selected
          ? 'border-[color:var(--foreground)] bg-[color:var(--foreground)] text-[color:var(--background)] font-medium'
          : 'border-[color:var(--border)] text-[color:var(--foreground-secondary)] hover:bg-[color:var(--surface-hover)]'
      )}
    >
      {selected && <Check size={13} strokeWidth={3} />}
      {children}
    </button>
  );
}

export function Checkbox({ checked, onChange, children, error }) {
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[color:var(--border)] bg-[color:var(--background-secondary)] p-4 transition-colors hover:bg-[color:var(--surface-hover)]">
        <input
          type="checkbox"
          checked={!!checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded accent-[#E50914]"
        />
        <span className="text-sm leading-relaxed text-[color:var(--foreground-secondary)]">{children}</span>
      </label>
      <FieldError message={error} className="ml-1" />
    </div>
  );
}

/**
 * One document row: label + status on the left, Upload / Replace / Remove on the right.
 * `file` is `{ name }` once attached.
 */
export function FileField({ label, required, optional, hint, file, uploading, error, accept, onSelect, onRemove }) {
  const inputId = React.useId();
  return (
    <div>
      <div
        className={cx(
          'flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center',
          error ? 'border-[color:var(--danger-fg)]' : 'border-[color:var(--border)]',
          'bg-[color:var(--background-secondary)]'
        )}
      >
        <span
          className={cx(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
            file ? 'bg-[color:var(--success-bg)] text-[color:var(--success-fg)]' : 'bg-[color:var(--surface)] text-[color:var(--muted-foreground)]'
          )}
        >
          {file ? <Check size={18} strokeWidth={2.5} /> : <Paperclip size={18} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline gap-1.5 text-sm font-semibold text-[color:var(--foreground)]">
            {label}
            {required && <span className="text-[color:var(--primary)]" aria-hidden>*</span>}
            {optional && <span className="text-xs font-normal text-[color:var(--muted-foreground)]">Optional</span>}
          </p>
          <p className="mt-0.5 truncate text-xs text-[color:var(--muted-foreground)]">
            {uploading ? 'Uploading…' : file ? file.name : hint}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {file && onRemove && !uploading && (
            <button
              type="button"
              onClick={onRemove}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-[color:var(--muted-foreground)] hover:bg-[color:var(--surface-hover)] hover:text-[color:var(--foreground)]"
            >
              <X size={14} /> Remove
            </button>
          )}
          <label
            htmlFor={inputId}
            className={cx(
              'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[color:var(--border)] bg-[color:var(--surface)] px-3.5 text-xs font-semibold text-[color:var(--foreground)] transition-colors hover:bg-[color:var(--surface-hover)]',
              uploading && 'pointer-events-none opacity-60'
            )}
          >
            {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {file ? 'Replace' : 'Upload'}
          </label>
          <input
            id={inputId}
            type="file"
            accept={accept}
            disabled={uploading}
            className="sr-only"
            onChange={(e) => {
              const selected = e.target.files?.[0];
              if (selected) onSelect(selected, e);
              e.target.value = '';
            }}
          />
        </div>
      </div>
      <FieldError message={error} className="ml-1" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Feedback & actions                                                  */
/* ------------------------------------------------------------------ */

const NOTICE_TONES = {
  neutral: 'border-[color:var(--border)] bg-[color:var(--background-secondary)] text-[color:var(--foreground-secondary)]',
  success: 'border-[color:var(--success-fg)]/25 bg-[color:var(--success-bg)] text-[color:var(--success-fg)]',
  warning: 'border-[color:var(--warning-fg)]/25 bg-[color:var(--warning-bg)] text-[color:var(--warning-fg)]',
  danger: 'border-[color:var(--danger-fg)]/25 bg-[color:var(--danger-bg)] text-[color:var(--danger-fg)]',
};

export function Notice({ icon: Icon, title, tone = 'neutral', children, className }) {
  return (
    <div className={cx('flex items-start gap-3 rounded-xl border p-4', NOTICE_TONES[tone], className)}>
      {Icon && <Icon size={18} className="mt-0.5 shrink-0" />}
      <div className="min-w-0 text-sm leading-relaxed">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cx(title && 'mt-0.5', tone === 'neutral' && 'text-[color:var(--muted-foreground)]')}>{children}</div>}
      </div>
    </div>
  );
}

const BUTTON_VARIANTS = {
  // Inverted foreground — the dashboard's standard primary button (see settings page).
  primary: 'bg-[color:var(--foreground)] text-[color:var(--background)] hover:opacity-90 shadow-sm',
  // Brand red — reserved for the final, committing action.
  accent: 'bg-[color:var(--primary)] text-white hover:bg-[color:var(--primary-strong)] shadow-sm',
  secondary: 'border border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--foreground)] hover:bg-[color:var(--surface-hover)]',
  ghost: 'text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] hover:bg-[color:var(--surface-hover)]',
};

export function Button({ variant = 'primary', loading, disabled, className, children, ...props }) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={cx(
        'inline-flex h-10 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-all active:scale-[0.98]',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
        BUTTON_VARIANTS[variant],
        className
      )}
      {...props}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

/** Read-only label/value rows for review screens. */
export function SummaryCard({ title, onEdit, children }) {
  return (
    <div className="rounded-xl border border-[color:var(--border)]">
      <div className="flex items-center justify-between border-b border-[color:var(--border)] px-4 py-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {onEdit && (
          <button type="button" onClick={onEdit} className="text-xs font-semibold text-[color:var(--primary)] hover:text-[color:var(--primary-strong)]">
            Edit
          </button>
        )}
      </div>
      <dl className="divide-y divide-[color:var(--border)]">{children}</dl>
    </div>
  );
}

export function SummaryRow({ label, children }) {
  const empty = children === undefined || children === null || children === '' || (Array.isArray(children) && children.length === 0);
  return (
    <div className="grid grid-cols-1 gap-1 px-4 py-3 @xl:grid-cols-[180px_minmax(0,1fr)] @xl:gap-4">
      <dt className="text-xs @xl:text-sm text-[color:var(--muted-foreground)]">{label}</dt>
      <dd className={cx('text-sm break-words', empty ? 'text-[color:var(--muted-foreground)]' : 'text-[color:var(--foreground)]')}>
        {empty ? 'Not provided' : children}
      </dd>
    </div>
  );
}

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="animate-spin text-[color:var(--primary)]" size={32} />
        <p className="text-sm text-[color:var(--muted-foreground)]">{label}</p>
      </div>
    </div>
  );
}
