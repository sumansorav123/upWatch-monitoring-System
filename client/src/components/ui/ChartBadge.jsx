import { Search, X, CheckCircle, Loader2, Menu, MailCheck, Lock } from 'lucide-react';

export function ChartBadge({ title, children, subtitle }) {
  return (
    <div className="inline-flex flex-col items-start gap-1 rounded-md border border-slate-200 bg-white/5 px-3 py-2">
      <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{title}</span>
      <span className="text-lg font-semibold leading-tight text-slate-900 dark:text-white">{children}</span>
      {subtitle && (
        <span className="text-[11px] font-normal text-slate-500">{subtitle}</span>
      )}
    </div>
  );
}

export function ErrorBadge({ title, children, subtitle }) {
  return (
    <div className="inline-flex flex-col items-start gap-1 rounded-md border border-slate-200 bg-red-50 px-3 py-2">
      <span className="text-[11px] font-medium uppercase tracking-wide text-red-500">{title}</span>
      <span className="text-lg font-semibold leading-tight text-red-700">{children}</span>
      {subtitle && (
        <span className="text-[11px] font-normal text-red-400">{subtitle}</span>
      )}
    </div>
  );
}

export function LoadingSkeleton({ className = 'w-full h-4', variant = 'pulse' }) {
  if (variant === 'pulse') {
    return <div className={`animate-pulse rounded bg-slate-200 ${className}`} />;
  }
  if (variant === 'bars') {
    return (
      <div className="flex items-end gap-1">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className="w-2 animate-pulse rounded-sm bg-slate-200"
            style={{ height: `${12 + i * 6}px` }}
          />
        ))}
      </div>
    );
  }
  if (variant === 'cards') {
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="rounded-xl bg-white p-4 shadow-sm">
            <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
            <div className="mt-3 h-6 w-full animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>
    );
  }
  return <div className="h-4 w-48 animate-pulse rounded bg-slate-200" />;
}