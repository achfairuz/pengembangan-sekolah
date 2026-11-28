import { CalendarClock, Trash2 } from 'lucide-react';
import { DUE_STATUS_META, formatDateTime, getDueStatus, type AssignmentWithRelations } from '@sekolah/shared';
import { Badge } from '@/components/ui/badge';

interface AssignmentCardProps {
  assignment: AssignmentWithRelations;
  showClass?: boolean;
  onDelete?: (assignment: AssignmentWithRelations) => void;
}

export function AssignmentCard({ assignment, showClass, onDelete }: AssignmentCardProps) {
  const due = DUE_STATUS_META[getDueStatus(assignment.due_at)];

  return (
    <article className="rounded-xl border border-slate-100 bg-white p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Badge tone="primary">{assignment.subject?.name ?? 'Mapel'}</Badge>
        {showClass && assignment.class && <Badge>{assignment.class.name}</Badge>}
        <Badge tone={due.tone}>{due.label}</Badge>
        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(assignment)}
            className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
            aria-label={`Hapus tugas ${assignment.title}`}
          >
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
      <h3 className="font-semibold text-slate-900">{assignment.title}</h3>
      {assignment.description && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{assignment.description}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <CalendarClock className="size-3.5" /> Tenggat {formatDateTime(assignment.due_at)}
        </span>
        {assignment.teacher && <span>{assignment.teacher.full_name}</span>}
      </div>
    </article>
  );
}
