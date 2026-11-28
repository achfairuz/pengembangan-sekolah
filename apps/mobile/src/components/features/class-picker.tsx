import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queries } from '@/lib/api';
import { ChipSelect } from '@/components/ui/chip-select';
import { LoadingView } from '@/components/ui/feedback';

interface ClassPickerProps {
  value: string | null;
  onChange: (classId: string) => void;
}

/** Pilih kelas; kelas pertama dipilih otomatis agar layar langsung berisi. */
export function ClassPicker({ value, onChange }: ClassPickerProps) {
  const { data: classes = [], isPending } = useQuery(queries.classes());

  useEffect(() => {
    const first = classes[0];
    if (!value && first) onChange(first.id);
  }, [classes, value, onChange]);

  if (isPending) return <LoadingView label="Memuat kelas..." />;

  return (
    <ChipSelect
      accessibilityLabel="Pilih kelas"
      value={value}
      onChange={onChange}
      options={classes.map((item) => ({ value: item.id, label: item.name }))}
    />
  );
}
