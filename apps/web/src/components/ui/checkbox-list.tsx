'use client';

import { useMemo, useState } from 'react';

interface CheckboxOption {
  value: string;
  label: string;
  hint?: string;
}

interface CheckboxListProps {
  label: string;
  options: CheckboxOption[];
  value: string[];
  onChange: (value: string[]) => void;
  emptyText?: string;
}

/** Pilihan banyak (mis. mapel diampu, anak dari orang tua) dengan pencarian. */
export function CheckboxList({ label, options, value, onChange, emptyText = 'Tidak ada pilihan' }: CheckboxListProps) {
  const [query, setQuery] = useState('');
  const selected = new Set(value);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return keyword ? options.filter((option) => option.label.toLowerCase().includes(keyword)) : options;
  }, [options, query]);

  const toggle = (id: string) => onChange(selected.has(id) ? value.filter((item) => item !== id) : [...value, id]);

  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-medium text-slate-700">
        {label} <span className="font-normal text-slate-400">({value.length} dipilih)</span>
      </legend>
      {options.length > 6 && (
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari..."
          className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-primary-500 focus:outline-none"
        />
      )}
      <div className="max-h-52 space-y-0.5 overflow-y-auto rounded-lg border border-slate-200 p-1.5">
        {filtered.length === 0 && <p className="p-2 text-sm text-slate-400">{emptyText}</p>}
        {filtered.map((option) => (
          <label key={option.value} className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-slate-50">
            <input
              type="checkbox"
              checked={selected.has(option.value)}
              onChange={() => toggle(option.value)}
              className="size-4 rounded border-slate-300 text-primary-700"
            />
            <span className="text-sm text-slate-700">{option.label}</span>
            {option.hint && <span className="ml-auto text-xs text-slate-400">{option.hint}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
