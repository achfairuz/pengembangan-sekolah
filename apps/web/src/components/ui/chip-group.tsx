import { cn } from '@/lib/cn';

interface ChipOption<T extends string | number> {
  value: T;
  label: string;
}

interface ChipGroupProps<T extends string | number> {
  options: ChipOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  label: string;
  size?: 'sm' | 'md';
}

/** Pilihan cepat berbentuk chip (pengganti dropdown untuk opsi sedikit). */
export function ChipGroup<T extends string | number>({ options, value, onChange, label, size = 'md' }: ChipGroupProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'rounded-full border font-medium transition-colors',
              size === 'sm' ? 'px-3 py-1 text-xs' : 'px-4 py-1.5 text-sm',
              active
                ? 'border-primary-700 bg-primary-700 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-primary-200 hover:bg-primary-50',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
