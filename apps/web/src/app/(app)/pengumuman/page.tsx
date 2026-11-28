'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Megaphone, Plus } from 'lucide-react';
import { can, type AnnouncementWithAuthor } from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { useSchoolQueries } from '@/hooks/use-school-query';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/page-header';
import { AnnouncementCard } from '@/components/features/announcements/announcement-card';
import { AnnouncementDetailModal } from '@/components/features/announcements/announcement-detail-modal';
import { AnnouncementFormModal } from '@/components/features/announcements/announcement-form-modal';

export default function AnnouncementsPage() {
  const profile = useProfile();
  const queries = useSchoolQueries();
  const query = useQuery(queries.announcements());
  const [selected, setSelected] = useState<AnnouncementWithAuthor | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const canCreate = can(profile.role, 'announcement:create');

  return (
    <>
      <PageHeader
        title="Pengumuman"
        description="Informasi terbaru dari sekolah."
        action={
          canCreate && (
            <Button icon={<Plus className="size-4" />} onClick={() => setFormOpen(true)}>
              Buat Pengumuman
            </Button>
          )
        }
      />

      <AsyncContent
        query={query}
        isEmpty={isEmptyArray}
        empty={<EmptyState icon={<Megaphone className="size-6" />} title="Belum ada pengumuman" />}
      >
        {(items) => (
          <div className="grid gap-3 md:grid-cols-2">
            {items.map((item) => (
              <AnnouncementCard key={item.id} announcement={item} onOpen={setSelected} />
            ))}
          </div>
        )}
      </AsyncContent>

      <AnnouncementDetailModal announcement={selected} onClose={() => setSelected(null)} />
      {canCreate && <AnnouncementFormModal open={formOpen} onClose={() => setFormOpen(false)} />}
    </>
  );
}
