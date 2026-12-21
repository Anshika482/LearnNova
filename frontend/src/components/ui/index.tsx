import React from 'react';
import { Loader2 } from 'lucide-react';
import { MasteryLevel } from '../../types';

export const Logo: React.FC<{ size?: 'sm' | 'md' | 'lg'; light?: boolean }> = ({ size = 'md', light = false }) => {
  const iconCls = size === 'sm' ? 'w-8 h-8 rounded-xl' : size === 'lg' ? 'w-11 h-11 rounded-2xl' : 'w-9 h-9 rounded-xl';
  const textCls = size === 'sm' ? 'text-[17px]' : size === 'lg' ? 'text-2xl' : 'text-[19px]';
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className={`${iconCls} ${light ? 'bg-white/10 ring-1 ring-white/20' : 'bg-ink'} flex items-center justify-center shadow-sm`}>
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 4L2.5 9l9.5 5 9.5-5L12 4z" stroke="#D95D39" fill="rgba(217, 93, 57, 0.16)" />
          <path d="M6.5 11.2V16c0 1.6 2.5 2.8 5.5 2.8s5.5-1.2 5.5-2.8v-4.8" stroke="#FFFFFF" />
          <path d="M21 10v4.5" stroke="#D95D39" />
        </svg>
      </span>
      <span className={`${textCls} font-display font-extrabold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>
        Learn<span className={light ? 'text-coral-200' : 'text-coral-500'}>ova</span>
      </span>
    </span>
  );
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'teal' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary', size = 'md', loading, disabled, children, className = '', ...rest
}) => {
  const base = 'inline-flex items-center justify-center gap-2 font-semibold rounded-full transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-55 disabled:cursor-not-allowed active:scale-[0.99]';
  const variants: Record<string, string> = {
    primary: 'bg-ink text-white hover:bg-[#2A313E] shadow-sm hover:shadow-elevated',
    accent: 'gradient-cobalt text-white hover:opacity-95 shadow-sm hover:shadow-elevated',
    secondary: 'bg-periwinkle-100 text-indigo-700 hover:bg-periwinkle-200 border border-indigo-200/70',
    teal: 'bg-teal-600 text-white hover:bg-teal-700 shadow-sm',
    outline: 'border border-slate-300 bg-white text-ink hover:bg-slate-50 hover:border-slate-400',
    ghost: 'text-slate-600 hover:bg-slate-200/60 hover:text-ink',
    danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
  };
  const sizes: Record<string, string> = {
    sm: 'px-3.5 py-1.5 text-xs',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-7 py-3.5 text-[15px]',
  };
  return (
    <button disabled={disabled || loading} className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest}>
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
};

export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 shadow-card ${className}`}>{children}</div>
);

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string; hint?: string }
>(({ label, error, hint, className = '', id, ...rest }, ref) => {
  const inputId = id || rest.name;
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-700 mb-1.5">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
          error ? 'border-red-400 focus:border-red-500' : 'border-slate-200 focus:border-indigo-500'
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
});
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string }
>(({ label, error, className = '', id, ...rest }, ref) => (
  <div className="w-full">
    {label && <label htmlFor={id || rest.name} className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>}
    <textarea
      ref={ref}
      id={id || rest.name}
      className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
        error ? 'border-red-400' : 'border-slate-200 focus:border-indigo-500'
      } ${className}`}
      {...rest}
    />
    {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
  </div>
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string }
>(({ label, error, className = '', children, id, ...rest }, ref) => (
  <div className="w-full">
    {label && <label htmlFor={id || rest.name} className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>}
    <select
      ref={ref}
      id={id || rest.name}
      className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
        error ? 'border-red-400' : 'border-slate-200 focus:border-indigo-500'
      } ${className}`}
      {...rest}
    >
      {children}
    </select>
    {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
  </div>
));
Select.displayName = 'Select';

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: 'indigo' | 'violet' | 'teal' | 'amber' | 'red' | 'slate' | 'emerald' | 'cyan' | 'coral';
  className?: string;
}> = ({ children, tone = 'slate', className = '' }) => {
  const tones: Record<string, string> = {
    indigo: 'bg-periwinkle-100 text-indigo-700 border-periwinkle-200',
    violet: 'bg-lavender text-violet-700 border-violet-200/80',
    teal: 'bg-sage-100 text-teal-700 border-sage-200',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    amber: 'bg-sand-100 text-amber-800 border-sand-200',
    coral: 'bg-coral-50 text-coral-600 border-coral-200',
    red: 'bg-red-50 text-red-700 border-red-200/80',
    cyan: 'bg-cyan-50 text-cyan-800 border-cyan-200/80',
    slate: 'bg-slate-100 text-slate-700 border-slate-200/80',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
};

export const MasteryBadge: React.FC<{ level: MasteryLevel }> = ({ level }) => {
  const map: Record<MasteryLevel, { label: string; tone: 'emerald' | 'teal' | 'amber' | 'red' | 'slate' }> = {
    MASTERED: { label: 'Mastered', tone: 'emerald' },
    PROFICIENT: { label: 'Proficient', tone: 'teal' },
    DEVELOPING: { label: 'Developing', tone: 'amber' },
    NEEDS_PRACTICE: { label: 'Needs Practice', tone: 'red' },
    INSUFFICIENT_DATA: { label: 'Insufficient Data', tone: 'slate' },
  };
  const cfg = map[level] || map.INSUFFICIENT_DATA;
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
};

export const ProgressBar: React.FC<{ value: number; color?: 'indigo' | 'teal' | 'amber' | 'red' | 'violet'; className?: string }> = ({
  value, color = 'indigo', className = '',
}) => {
  const pct = Math.max(0, Math.min(100, value));
  const bg = {
    indigo: 'bg-indigo-600',
    teal: 'bg-teal-600',
    amber: 'bg-amber-500',
    red: 'bg-red-500',
    violet: 'bg-violet-600',
  }[color];
  return (
    <div className={`w-full h-2 rounded-full bg-slate-200/70 overflow-hidden ${className}`}>
      <div className={`h-full rounded-full transition-all duration-500 ${bg}`} style={{ width: `${pct}%` }} />
    </div>
  );
};

export const Skeleton: React.FC<{ className?: string }> = ({ className = 'h-5 w-full' }) => (
  <div className={`animate-pulse rounded-xl bg-slate-200/75 ${className}`} />
);

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-dashed border-slate-300 bg-white/60">
    <div className="w-12 h-12 rounded-2xl bg-periwinkle-100 text-indigo-700 flex items-center justify-center mb-3">{icon}</div>
    <h3 className="text-base font-bold text-ink">{title}</h3>
    <p className="text-sm text-slate-500 mt-1 max-w-md">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  icon: React.ReactNode;
  accent?: 'indigo' | 'teal' | 'violet' | 'amber' | 'cyan' | 'coral';
  subtitle?: string;
}> = ({ label, value, icon, accent = 'indigo', subtitle }) => {
  const accentCls = {
    indigo: 'bg-periwinkle-100 text-indigo-700',
    teal: 'bg-sage-100 text-teal-700',
    violet: 'bg-lavender text-violet-700',
    amber: 'bg-sand-100 text-amber-800',
    coral: 'bg-coral-50 text-coral-600',
    cyan: 'bg-cyan-50 text-cyan-700',
  }[accent];
  return (
    <Card className="p-5 flex items-start justify-between gap-3 hover:shadow-soft transition-shadow">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
        <p className="text-2xl font-display font-extrabold text-ink mt-1.5">{value}</p>
        {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
      </div>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accentCls}`}>{icon}</div>
    </Card>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ open, onClose, title, children, maxWidth = 'max-w-lg' }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className={`bg-white rounded-2xl shadow-2xl border border-slate-200 w-full ${maxWidth} max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-ink rounded-lg p-1 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, action }) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
    <div>
      <h1 className="text-2xl sm:text-[28px] font-display font-extrabold tracking-tight text-ink">{title}</h1>
      {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
    </div>
    {action && <div className="flex items-center gap-2.5 shrink-0">{action}</div>}
  </div>
);

export const PasswordStrength: React.FC<{ password: string }> = ({ password }) => {
  if (!password) return null;
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  const pct = (score / 5) * 100;
  const label = score <= 2 ? 'Weak' : score <= 3 ? 'Fair' : score === 4 ? 'Good' : 'Strong';
  const color = score <= 2 ? 'red' : score <= 3 ? 'amber' : score === 4 ? 'indigo' : 'teal';
  return (
    <div className="mt-1.5">
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-slate-500">Password strength</span>
        <span className="font-semibold text-slate-700">{label}</span>
      </div>
      <ProgressBar value={pct} color={color} />
    </div>
  );
};
