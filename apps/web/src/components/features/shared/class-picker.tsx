'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSchoolQueries } from '@/hooks/use-school-query';
import { ChipGroup } from '@/components/ui/chip-group';

interface ClassPickerProps {
  value: string | null;
  onChange: (classId: string) => void;
  /** Pilih kelas pertama otomatis bila belum ada pilihan. */
  autoSelect?: boolean;
}

export function ClassPicker({ value, onChange, autoSelect = true }: ClassPickerProps) {
  const queries = useSchoolQueries();
  const { data: classes = [], isPending } = useQuery(queries.classes());

  useEffect(() => {
    const first = classes[0];
    if (autoSelect && !value && first) onChange(first.id);
  }, [autoSelect, classes, value, onChange]);

  if (isPending) return <div className="h-8 w-48 animate-pulse rounded-full bg-slate-100" />;

  return (
    <ChipGroup
      label="Pilih kelas"
      value={value}
      onChange={onChange}
      options={classes.map((item) => ({ value: item.id, label: item.name }))}
    />
  );
}
