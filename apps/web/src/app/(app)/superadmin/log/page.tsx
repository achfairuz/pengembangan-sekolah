'use client';

import { useQuery } from '@tanstack/react-query';
import {
  AUDIT_ACTION_LABELS,
  AUDIT_TARGET_LABELS,
  ROLE_LABELS,
  formatDateTime,
  type AuditLogWithActor,
  type Json,
} from '@sekolah/shared';
import { useSchoolQueries } from '@/hooks/use-school-query';
import { RequirePermission } from '@/components/features/shared/admin-only';
import { AsyncContent } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { DataTable, type Column } from '@/components/ui/data-table';
import { PageHeader } from '@/components/ui/page-header';

const IGNORED_FIELDS = new Set(['updated_at', 'created_at', 'id']);
type JsonRecord = Record<string, Json | undefined>;

const asRecord = (value: Json | undefined): JsonRecord | null =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as JsonRecord) : null;

const show = (value: Json | undefined) => (value === null || value === undefined || value === '' ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value));

/** Ringkasan isi perubahan: field yang berubah (ubah), atau data yang ditambah/dihapus. */
function ChangeDetails({ log }: { log: AuditLogWithActor }) {
  const details = asRecord(log.details);
  const before = asRecord(details?.old);
  const after = asRecord(details?.new);

  if (before && after) {
    const changed = Object.keys(after).filter((key) => !IGNORED_FIELDS.has(key) && JSON.stringify(before[key]) !== JSON.stringify(after[key]));
    if (changed.length === 0) return <span className="text-slate-400">Tanpa perubahan isi</span>;
    return (
      <ul className="space-y-0.5 text-xs">
        {changed.map((key) => (
          <li key={key}>
            <span className="font-medium text-slate-700">{key}</span>: <span className="text-red-600 line-through">{show(before[key])}</span> →{' '}
            <span className="text-green-700">{show(after[key])}</span>
          </li>
        ))}
      </ul>
    );
  }

  const row = after ?? before;
  if (row) {
    const preview = ['title', 'name', 'description', 'category', 'amount', 'receipt_no', 'period', 'status']
      .filter((key) => row[key] !== undefined && row[key] !== null)
      .map((key) => `${key}: ${show(row[key])}`)
      .join(' · ');
    return <span className="text-xs text-slate-600">{preview || '—'}</span>;
  }

  const extra = details ? Object.entries(details).filter(([, value]) => value !== null && value !== undefined) : [];
  return extra.length ? <span className="text-xs text-slate-600">{extra.map(([key, value]) => `${key}: ${show(value)}`).join(' · ')}</span> : null;
}

const COLUMNS: Column<AuditLogWithActor>[] = [
  { header: 'Waktu', className: 'whitespace-nowrap text-xs', cell: (row) => formatDateTime(row.created_at) },
  {
    header: 'Pelaku',
    cell: (row) =>
      row.actor ? (
        <div>
          <p className="text-sm font-medium text-slate-900">{row.actor.full_name}</p>
          <p className="text-xs text-slate-500">{ROLE_LABELS[row.actor.role]}</p>
        </div>
      ) : (
        <span className="text-xs text-slate-400">Sistem</span>
      ),
  },
  {
    header: 'Aksi',
    cell: (row) => (
      <div className="space-y-0.5">
        <Badge tone={row.action.includes('delete') || row.action === 'block' ? 'danger' : 'info'}>{AUDIT_ACTION_LABELS[row.action] ?? row.action}</Badge>
        <p className="text-xs text-slate-500">{AUDIT_TARGET_LABELS[row.target_type] ?? row.target_type}</p>
      </div>
    ),
  },
  {
    header: 'Detail',
    cell: (row) => (
      <div className="max-w-xl space-y-0.5">
        {row.summary && <p className="text-sm text-slate-800">{row.summary}</p>}
        <ChangeDetails log={row} />
      </div>
    ),
  },
];

function AuditContent() {
  const queries = useSchoolQueries();
  const logs = useQuery(queries.auditLogs());
  return (
    <>
      <PageHeader
        title="Log Aktivitas"
        description="200 aktivitas terakhir: pengelolaan akun, pengaturan sekolah, dan semua perubahan data keuangan."
      />
      <AsyncContent query={logs}>
        {(rows) => (
          <DataTable
            rows={rows}
            columns={COLUMNS}
            rowKey={(row) => String(row.id)}
            searchText={(row) =>
              `${row.actor?.full_name ?? 'sistem'} ${AUDIT_ACTION_LABELS[row.action] ?? row.action} ${AUDIT_TARGET_LABELS[row.target_type] ?? row.target_type} ${row.summary ?? ''} ${JSON.stringify(row.details)}`
            }
            searchPlaceholder="Cari pelaku, aksi, atau isi data..."
            emptyTitle="Belum ada aktivitas"
          />
        )}
      </AsyncContent>
    </>
  );
}

export default function SystemAuditPage() {
  return (
    <RequirePermission permission="system:manage">
      <AuditContent />
    </RequirePermission>
  );
}
