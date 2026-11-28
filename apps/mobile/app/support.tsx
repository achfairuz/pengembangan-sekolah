import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  TICKET_CATEGORY_LABELS,
  TICKET_CATEGORY_OPTIONS,
  TICKET_STATUS_META,
  colors,
  formatDateTime,
  queryKeys,
  radius,
  validateTicket,
  type FieldErrors,
  type SupportTicketInput,
} from '@sekolah/shared';
import { api, queries } from '@/lib/api';
import { useProfile } from '@/hooks/use-auth';
import { useRefresh } from '@/hooks/use-refresh';
import { useSchoolMutation } from '@/hooks/use-school-mutation';
import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ChipSelect } from '@/components/ui/chip-select';
import { EmptyState, LoadingView } from '@/components/ui/feedback';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';

const EMPTY: SupportTicketInput = { category: 'account', subject: '', description: '' };

export default function SupportScreen() {
  const profile = useProfile();
  const queryClient = useQueryClient();
  const tickets = useQuery(queries.myTickets(profile.id));
  const [form, setForm] = useState<SupportTicketInput>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<SupportTicketInput>>({});
  const { refreshing, onRefresh } = useRefresh(() => queryClient.invalidateQueries({ queryKey: queryKeys.tickets.all }));

  const send = useSchoolMutation<SupportTicketInput>({
    mutationFn: (input) => api.system.createTicket(profile.id, input),
    invalidate: [queryKeys.tickets.all],
    successMessage: 'Laporan terkirim. Tim admin akan menindaklanjuti.',
    onSuccess: () => setForm(EMPTY),
  });

  const submit = () => {
    const validation = validateTicket(form);
    setErrors(validation.errors);
    if (validation.isValid) send.mutate(form);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Card style={styles.gap}>
        <AppText variant="heading">Laporkan kendala</AppText>
        <AppText variant="caption">Tidak bisa login, data salah, aplikasi error, atau permintaan lain.</AppText>
        <AppText variant="label">Jenis kendala</AppText>
        <ChipSelect
          options={TICKET_CATEGORY_OPTIONS}
          value={form.category}
          onChange={(category) => setForm({ ...form, category })}
          layout="wrap"
          accessibilityLabel="Jenis kendala"
        />
        <TextField label="Judul" value={form.subject} onChangeText={(subject) => setForm({ ...form, subject })} error={errors.subject} placeholder="Contoh: Nilai PTS tidak muncul" />
        <TextField
          label="Jelaskan kendalanya"
          multiline
          value={form.description}
          onChangeText={(description) => setForm({ ...form, description })}
          error={errors.description}
          hint="Sebutkan menu, kelas/mapel terkait, dan apa yang terjadi."
        />
        <Button title="Kirim Laporan" onPress={submit} loading={send.isPending} />
      </Card>

      <AppText variant="heading">Laporan saya</AppText>
      {tickets.isPending ? (
        <LoadingView />
      ) : (tickets.data ?? []).length === 0 ? (
        <EmptyState icon="chatbubbles-outline" title="Belum ada laporan" description="Laporan dan tanggapan admin tampil di sini." />
      ) : (
        (tickets.data ?? []).map((ticket) => (
          <Card key={ticket.id} style={styles.gap}>
            <View style={styles.badges}>
              <Badge label={TICKET_STATUS_META[ticket.status].label} tone={TICKET_STATUS_META[ticket.status].tone} />
              <Badge label={TICKET_CATEGORY_LABELS[ticket.category]} />
            </View>
            <AppText variant="subtitle">{ticket.subject}</AppText>
            <AppText variant="body">{ticket.description}</AppText>
            <AppText variant="caption">{formatDateTime(ticket.created_at)}</AppText>
            {ticket.response && (
              <View style={styles.response}>
                <AppText variant="label" color={colors.primary[700]}>
                  Tanggapan{ticket.handler ? ` · ${ticket.handler.full_name}` : ''}
                </AppText>
                <AppText variant="body">{ticket.response}</AppText>
              </View>
            )}
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 10 },
  badges: { flexDirection: 'row', gap: 6 },
  response: { backgroundColor: colors.primary[50], borderRadius: radius.md, padding: 12, gap: 4 },
});
