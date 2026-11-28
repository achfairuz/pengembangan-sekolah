import type { SchoolClient } from '../client';
import type { AnnouncementInput, AnnouncementWithAuthor } from '../types/domain';
import { AppError, assertOk, unwrap } from '../lib/errors';

const ANNOUNCEMENT_SELECT = '*, author:profiles!announcements_author_id_fkey(id, full_name)';

export function createAnnouncementService(db: SchoolClient) {
  return {
    /** Pengumuman tersemat tampil paling atas. Visibilitas per audiens dijaga RLS. */
    async list(options: { limit?: number } = {}): Promise<AnnouncementWithAuthor[]> {
      let query = db
        .from('announcements')
        .select(ANNOUNCEMENT_SELECT)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false });
      if (options.limit) query = query.limit(options.limit);
      return unwrap(await query);
    },

    async getById(id: string): Promise<AnnouncementWithAuthor> {
      return unwrap(await db.from('announcements').select(ANNOUNCEMENT_SELECT).eq('id', id).single());
    },

    /**
     * Membuat pengumuman. Untuk kategori libur, rentang tanggal juga dicatat ke
     * kalender akademik sehingga jadwal otomatis menampilkan hari libur.
     */
    async create(input: AnnouncementInput, authorId: string): Promise<void> {
      let eventId: string | null = null;

      if (input.category === 'holiday') {
        if (!input.holiday) throw new AppError('Tanggal libur wajib diisi.', 'VALIDATION');
        const event = unwrap(
          await db
            .from('calendar_events')
            .insert({
              title: input.title.trim(),
              description: input.content.trim(),
              type: 'holiday',
              start_date: input.holiday.startDate,
              end_date: input.holiday.endDate,
              created_by: authorId,
            })
            .select('id')
            .single(),
        );
        eventId = event.id;
      }

      const result = await db.from('announcements').insert({
        title: input.title.trim(),
        content: input.content.trim(),
        audience: input.audience,
        category: input.category,
        is_pinned: input.isPinned ?? false,
        author_id: authorId,
        event_id: eventId,
      });

      if (result.error && eventId) await db.from('calendar_events').delete().eq('id', eventId); // rollback
      assertOk(result);
    },

    async remove(id: string): Promise<void> {
      assertOk(await db.from('announcements').delete().eq('id', id));
    },
  };
}

export type AnnouncementService = ReturnType<typeof createAnnouncementService>;
