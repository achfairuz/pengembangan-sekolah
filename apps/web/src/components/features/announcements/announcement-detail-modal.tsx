'use client';

import { Trash2 } from 'lucide-react';
import {
  ANNOUNCEMENT_CATEGORY_LABELS,
  ANNOUNCEMENT_CATEGORY_TONES,
  AUDIENCE_LABELS,
  formatDateTime,
  isAdminRole,
  queryKeys,
  type AnnouncementWithAuthor,
} from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { getApi, useSchoolMutation } from '@/hooks/use-school-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';

interface Props {
  announcement: AnnouncementWithAuthor | null;
  onClose: () => void;
}

export function AnnouncementDetailModal({ announcement, onClose }: Props) {
  const profile = useProfile();
  const canDelete = announcement && (isAdminRole(profile.role) || announcement.author_id === profile.id);

  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().announcements.remove(id),
    invalidate: [queryKeys.announcements.all],
    successMessage: 'Pengumuman dihapus.',
    onSuccess: onClose,
  });

  return (
    <Modal
      open={announcement !== null}
      onClose={onClose}
      title={announcement?.title ?? ''}
      description={announcement ? `${announcement.author?.full_name ?? 'Sekolah'} · ${formatDateTime(announcement.created_at)}` : undefined}
      footer={
        <>
          {canDelete && (
            <Button
              variant="ghost"
              className="mr-auto text-red-600 hover:bg-red-50"
              icon={<Trash2 className="size-4" />}
              loading={remove.isPending}
              onClick={() => announcement && remove.mutate(announcement.id)}
            >
              Hapus
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
        </>
      }
    >
      {announcement && (
        <>
          <div className="flex flex-wrap gap-2">
            <Badge tone={ANNOUNCEMENT_CATEGORY_TONES[announcement.category]}>{ANNOUNCEMENT_CATEGORY_LABELS[announcement.category]}</Badge>
            <Badge tone="primary">Untuk: {AUDIENCE_LABELS[announcement.audience]}</Badge>
          </div>
          <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">{announcement.content}</p>
        </>
      )}
    </Modal>
  );
}
