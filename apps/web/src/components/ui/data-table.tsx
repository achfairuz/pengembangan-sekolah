'use client';

import { useMemo, useState } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { EmptyState } from './feedback';

export interface Column<T> {
  header: string;
  cell: (row: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  /** Teks yang dicari untuk tiap baris; kotak pencarian muncul bila diisi. */
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  actions?: (row: T) => React.ReactNode;
  emptyTitle?: string;
  toolbar?: React.ReactNode;
}

/** Tabel data reusable dengan pencarian & kolom aksi. */
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  searchText,
  searchPlaceholder = 'Cari...',
  actions,
  emptyTitle = 'Belum ada data',
  toolbar,
}: DataTableProps<T>) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword || !searchText) return rows;
    return rows.filter((row) => searchText(row).toLowerCase().includes(keyword));
  }, [rows, query, searchText]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {(searchText || toolbar) && (
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          {searchText && (
            <label className="relative flex-1">
              <span className="sr-only">{searchPlaceholder}</span>
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={searchPlaceholder}
                className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </label>
          )}
          {toolbar}
          <span className="text-xs text-slate-500">{filtered.length} data</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState title={query ? 'Tidak ada yang cocok' : emptyTitle} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                {columns.map((column) => (
                  <th key={column.header} scope="col" className={cn('px-4 py-3 font-semibold', column.className)}>
                    {column.header}
                  </th>
                ))}
                {actions && (
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    Aksi
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((row) => (
                <tr key={rowKey(row)} className="hover:bg-slate-50/60">
                  {columns.map((column) => (
                    <td key={column.header} className={cn('px-4 py-3 text-slate-700', column.className)}>
                      {column.cell(row)}
                    </td>
                  ))}
                  {actions && <td className="whitespace-nowrap px-4 py-3 text-right">{actions(row)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

interface RowActionsProps {
  label: string;
  onEdit?: () => void;
  onDelete?: () => void;
  children?: React.ReactNode;
}

/** Tombol aksi standar per baris: edit & hapus (+ aksi tambahan). */
export function RowActions({ label, onEdit, onDelete, children }: RowActionsProps) {
  return (
    <div className="inline-flex items-center gap-1">
      {children}
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          className="rounded-lg p-2 text-slate-500 hover:bg-primary-50 hover:text-primary-700"
          aria-label={`Ubah ${label}`}
          title="Ubah"
        >
          <Pencil className="size-4" />
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
          aria-label={`Hapus ${label}`}
          title="Hapus"
        >
          <Trash2 className="size-4" />
        </button>
      )}
    </div>
  );
}
