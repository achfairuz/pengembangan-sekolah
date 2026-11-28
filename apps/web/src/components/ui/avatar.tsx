import { getInitials } from '@sekolah/shared';
import { cn } from '@/lib/cn';

const SIZES = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-16 text-xl' } as const;

export function Avatar({ name, size = 'md' }: { name: string; size?: keyof typeof SIZES }) {
  return (
    <div
      aria-hidden
      className={cn('flex shrink-0 items-center justify-center rounded-full bg-primary-100 font-bold text-primary-700', SIZES[size])}
    >
      {getInitials(name)}
    </div>
  );
}
