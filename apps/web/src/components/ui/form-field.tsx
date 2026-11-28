import { useId } from 'react';
import { cn } from '@/lib/cn';

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: (props: { id: string; invalid: boolean; describedBy?: string }) => React.ReactNode;
}

/** Pembungkus label + pesan error yang aksesibel untuk semua jenis input. */
export function Field({ label, error, hint, required, children }: FieldProps) {
  const id = useId();
  const messageId = error || hint ? `${id}-message` : undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      {children({ id, invalid: Boolean(error), describedBy: messageId })}
      {(error || hint) && (
        <p id={messageId} className={cn('text-xs', error ? 'text-red-600' : 'text-slate-500')}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

const CONTROL_CLASS =
  'w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 disabled:bg-slate-50';

const controlClass = (invalid: boolean, extra?: string) =>
  cn(CONTROL_CLASS, invalid ? 'border-red-300' : 'border-slate-300', extra);

type Common = { label: string; error?: string; hint?: string };

export function TextField({ label, error, hint, required, className, ...props }: Common & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field label={label} error={error} hint={hint} required={required}>
      {({ id, invalid, describedBy }) => (
        <input
          id={id}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          required={required}
          className={controlClass(invalid, cn('h-10', className))}
          {...props}
        />
      )}
    </Field>
  );
}

export function TextAreaField({ label, error, hint, required, className, ...props }: Common & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Field label={label} error={error} hint={hint} required={required}>
      {({ id, invalid, describedBy }) => (
        <textarea
          id={id}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          required={required}
          className={controlClass(invalid, cn('min-h-28 py-2', className))}
          {...props}
        />
      )}
    </Field>
  );
}

interface SelectOption {
  value: string | number;
  label: string;
}

export function SelectField({
  label,
  error,
  hint,
  required,
  options,
  placeholder,
  className,
  ...props
}: Common & React.SelectHTMLAttributes<HTMLSelectElement> & { options: SelectOption[]; placeholder?: string }) {
  return (
    <Field label={label} error={error} hint={hint} required={required}>
      {({ id, invalid, describedBy }) => (
        <select
          id={id}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          required={required}
          className={controlClass(invalid, cn('h-10', className))}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
