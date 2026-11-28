'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Megaphone } from 'lucide-react';
import type { AnnouncementWithAuthor } from '@sekolah/shared';
import { useSchoolQueries } from '@/hooks/use-school-query';
import { ROUTES } from '@/lib/routes';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { AnnouncementCard } from '@/components/features/announcements/announcement-card';
import { AnnouncementDetailModal } from '@/components/features/announcements/announcement-detail-modal';

export function LatestAnnouncements() {
  const queries = useSchoolQueries();
  const query = useQuery(queries.announcements(4));
  const [selected, setSelected] = useState<AnnouncementWithAuthor | null>(null);

  return (
    <Card>
      <CardHeader
        icon={<Megaphone className="size-5" />}
        title="Pengumuman"
        action={
          <Link href={ROUTES.announcements} className="text-sm font-semibold text-primary-700 hover:underline">
            Semua
          </Link>
        }
      />
      <CardBody>
        <AsyncContent query={query} isEmpty={isEmptyArray} empty={<EmptyState title="Belum ada pengumuman" />}>
          {(items) => (
            <div className="space-y-2">
              {items.map((item) => (
                <AnnouncementCard key={item.id} announcement={item} onOpen={setSelected} compact />
              ))}
            </div>
          )}
        </AsyncContent>
      </CardBody>
      <AnnouncementDetailModal announcement={selected} onClose={() => setSelected(null)} />
    </Card>
  );
}
