import { Pin } from 'lucide-react';
import {
  ANNOUNCEMENT_CATEGORY_LABELS,
  ANNOUNCEMENT_CATEGORY_TONES,
  AUDIENCE_LABELS,
  formatRelativeDate,
  type AnnouncementWithAuthor,
} from '@sekolah/shared';
import { Badge } from '@/components/ui/badge';

interface AnnouncementCardProps {
  announcement: AnnouncementWithAuthor;
  onOpen: (announcement: AnnouncementWithAuthor) => void;
  compact?: boolean;
}

export function AnnouncementCard({ announcement, onOpen, compact }: AnnouncementCardProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(announcement)}
      className="w-full rounded-xl border border-slate-100 bg-white p-4 text-left transition hover:border-primary-200 hover:shadow-sm"
    >
      <div className="mb-1.5 flex flex-wrap items-center gap-2">
        {announcement.is_pinned && (
          <Badge tone="warning">
            <Pin className="size-3" /> Disematkan
          </Badge>
        )}
        <Badge tone={ANNOUNCEMENT_CATEGORY_TONES[announcement.category]}>{ANNOUNCEMENT_CATEGORY_LABELS[announcement.category]}</Badge>
        {!compact && <Badge tone="primary">{AUDIENCE_LABELS[announcement.audience]}</Badge>}
        <span className="text-xs text-slate-400">{formatRelativeDate(announcement.created_at)}</span>
      </div>
      <p className="font-semibold text-slate-900">{announcement.title}</p>
      <p className={compact ? 'mt-1 line-clamp-1 text-sm text-slate-500' : 'mt-1 line-clamp-2 text-sm text-slate-500'}>
        {announcement.content}
      </p>
    </button>
  );
}
