'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, Plus } from 'lucide-react';
import { can, isAdminRole, getDueStatus, queryKeys, type AssignmentWithRelations } from '@sekolah/shared';
import { useProfile, useViewerScope } from '@/hooks/use-auth';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/page-header';
import { AssignmentCard } from '@/components/features/assignments/assignment-card';
import { AssignmentFormModal } from '@/components/features/assignments/assignment-form-modal';

function splitByDue(items: AssignmentWithRelations[]) {
  const active = items.filter((item) => getDueStatus(item.due_at) !== 'overdue');
  const past = items.filter((item) => getDueStatus(item.due_at) === 'overdue').reverse();
  return { active, past };
}

export default function AssignmentsPage() {
  const profile = useProfile();
  const scope = useViewerScope();
  const queries = useSchoolQueries();
  const [formOpen, setFormOpen] = useState(false);

  const isStaff = can(profile.role, 'assignment:create');
  const filter = isStaff ? { teacherId: scope.teacherId } : { classId: scope.classId };
  const query = useQuery(queries.assignments(filter, isStaff || Boolean(scope.classId)));

  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().assignments.remove(id),
    invalidate: [queryKeys.assignments.all],
    successMessage: 'Tugas dihapus.',
  });

  const handleDelete = (assignment: AssignmentWithRelations) => {
    if (window.confirm(`Hapus tugas "${assignment.title}"?`)) remove.mutate(assignment.id);
  };

  const canDelete = (assignment: AssignmentWithRelations) =>
    isAdminRole(profile.role) || assignment.teacher_id === profile.id;

  return (
    <>
      <PageHeader
        title="Tugas"
        description={isStaff ? 'Kelola tugas yang Anda berikan.' : 'Daftar tugas dan tenggat pengumpulan.'}
        action={
          isStaff && (
            <Button icon={<Plus className="size-4" />} onClick={() => setFormOpen(true)}>
              Buat Tugas
            </Button>
          )
        }
      />

      <AsyncContent
        query={query}
        isEmpty={isEmptyArray}
        empty={<EmptyState icon={<ClipboardList className="size-6" />} title="Belum ada tugas" description="Tugas baru akan muncul di sini." />}
      >
        {(items) => {
          const { active, past } = splitByDue(items);
          return (
            <div className="space-y-8">
              <section>
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Aktif ({active.length})</h2>
                {active.length === 0 ? (
                  <p className="text-sm text-slate-500">Tidak ada tugas aktif. 🎉</p>
                ) : (
                  <div className="grid gap-3 md:grid-cols-2">
                    {active.map((item) => (
                      <AssignmentCard key={item.id} assignment={item} showClass={isStaff} onDelete={canDelete(item) ? handleDelete : undefined} />
                    ))}
                  </div>
                )}
              </section>
              {past.length > 0 && (
                <section>
                  <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Sudah lewat ({past.length})</h2>
                  <div className="grid gap-3 opacity-80 md:grid-cols-2">
                    {past.map((item) => (
                      <AssignmentCard key={item.id} assignment={item} showClass={isStaff} onDelete={canDelete(item) ? handleDelete : undefined} />
                    ))}
                  </div>
                </section>
              )}
            </div>
          );
        }}
      </AsyncContent>

      {isStaff && <AssignmentFormModal open={formOpen} onClose={() => setFormOpen(false)} />}
    </>
  );
}
