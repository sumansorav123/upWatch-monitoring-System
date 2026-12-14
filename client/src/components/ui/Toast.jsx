import { Search, X, CheckCircle, Loader2, Menu, MailCheck, Lock } from 'lucide-react';

export function Input({ label, type = 'text', placeholder = '', className = '', disabled, required = true, ...props }) {
  const requiredAsterisk = required ? '<span className="text-red-500 ml-1">*</span>' : '';

  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-slate-700 mb-1">
        {label}{requiredAsterisk}
      </label>
      <input
        type={type}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm shadow-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
        {...props}
      />
    </div>
  );
}

export function Select({ label, options, value, onChange, disabled = false, className = '', ...props }) {
  const requiredAsterisk = '';

  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}{requiredAsterisk}</label>
      <select
        onChange={onChange}
        disabled={disabled}
        className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
        {...props}
      >
        <option disabled>{options[0]}</option>
        {options.map((opt, idx) => (
          <option key={idx} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Badge({
  children,
  variant = 'default',
  className = '',
  ...props
}) {
  const variants = {
    default: 'inline-flex items-center rounded-full px-2 py-1 text-xs font-medium',
    success: 'inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-green-100 text-green-800',
    error: 'inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-red-100 text-red-800',
    warning: 'inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-amber-100 text-amber-800',
    info: 'inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-slate-100 text-slate-700',
  };

  return (
    <span className={`${variants[variant]} ${className}`} {...props}>
      {children}
    </span>
  );
}

export function Toast({
  title,
  description,
  variant = 'default',
  duration = 4000,
  onClose,
}) {
  const [isVisible, setIsVisible] = React.useState(true);
  const [hasDismissed, setHasDismissed] = React.useState(false);

  // Auto-dismiss
  React.useEffect(() => {
    const timer = setTimeout(() => setIsVisible(false), duration);
    return () => clearTimeout(timer);
  }, [duration, isVisible]);

  const handleClose = () => {
    setHasDismissed(true);
    if (onClose) onClose();
    setIsVisible(false);
  };

  if (!isVisible) return null;

  const bgColors = {
    default: 'bg-slate-900',
    success: 'bg-green-600',
    error: 'bg-red-600',
    warning: 'bg-amber-600',
    info: 'bg-slate-800',
  };
  const textColors = {
    default: 'text-white',
    success: 'text-white',
    error: 'text-white',
    warning: 'text-slate-900',
    info: 'text-slate-200',
  };

  return (
    <div
      role="alert"
      aria-live="polite"
      aria-atomic="true"
      className={`fixed bottom-4 left-4 z-50 ${bgColors[variant]} ${textColors[variant]} text-sm rounded-lg p-4 shadow-lg max-w-md animate-slide-in`}
      onClick={handleClose}
    >
      <div className="flex">
        <div className="flex-shrink-0">
          {/** Simple icon based on variant */}
          {/** In production, use lucide icons */}
        </div>
        <div className="ml-3 flex-1 whitespace-nowrap">
          <p className="font-medium">{title}</p>
          <p className="mt-1 text-sm opacity-90">{description}</p>
        </div>
        <button
          type="button"
          className="-ml-2 mr-3 text-20 XL:ml-3 opacity-80 hover:opacity-100"
          onClick={handleClose}
          aria-label="Close toast"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}