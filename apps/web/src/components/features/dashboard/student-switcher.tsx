'use client';

import { authActions, useAuth } from '@/hooks/use-auth';
import { ChipGroup } from '@/components/ui/chip-group';

/** Untuk orang tua dengan lebih dari satu anak: pilih anak yang datanya ditampilkan. */
export function StudentSwitcher() {
  const { profile, students, activeStudentId } = useAuth();
  if (profile?.role !== 'parent' || students.length === 0) return null;

  if (students.length === 1) {
    const [child] = students;
    return (
      <p className="text-sm text-slate-500">
        Menampilkan data <span className="font-semibold text-slate-700">{child?.full_name}</span>
        {child?.class ? ` · ${child.class.name}` : ''}
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-sm text-slate-500">Lihat data anak:</span>
      <ChipGroup
        label="Pilih anak"
        size="sm"
        value={activeStudentId}
        onChange={authActions.setActiveStudent}
        options={students.map((student) => ({ value: student.id, label: student.full_name }))}
      />
    </div>
  );
}
