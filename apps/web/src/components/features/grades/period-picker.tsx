'use client';

import { SEMESTER_OPTIONS, type AcademicPeriod } from '@sekolah/shared';
import { ChipGroup } from '@/components/ui/chip-group';

/** Pilih semester (tahun ajaran mengikuti pengaturan sekolah). */
export function PeriodPicker({ value, onChange }: { value: AcademicPeriod; onChange: (period: AcademicPeriod) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <ChipGroup
        label="Semester"
        options={SEMESTER_OPTIONS}
        value={value.semester}
        onChange={(semester) => onChange({ ...value, semester })}
      />
      <span className="text-sm text-slate-500">Tahun ajaran {value.academicYear}</span>
    </div>
  );
}
