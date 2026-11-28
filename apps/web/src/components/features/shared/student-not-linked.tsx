import { Card, CardBody } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';

/** Tampil bila akun siswa/orang tua belum ditautkan ke data siswa atau kelas. */
export function StudentNotLinked() {
  return (
    <Card>
      <CardBody>
        <EmptyState title="Data siswa belum terhubung" description="Hubungi admin sekolah untuk menautkan akun Anda." />
      </CardBody>
    </Card>
  );
}
