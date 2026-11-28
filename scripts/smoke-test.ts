/**
 * Tes end-to-end ke Supabase memakai service yang sama dengan aplikasi (packages/shared).
 * Tidak ada akun yang ditulis di kode — akun & sandi diberikan lewat env:
 *
 *   SMOKE_PASSWORD=...  SMOKE_ADMIN=... SMOKE_TEACHER=... SMOKE_STUDENT=... SMOKE_PARENT=...
 *   npx tsx scripts/smoke-test.ts
 *
 * URL & publishable key dibaca dari apps/web/.env.local.
 */
import { existsSync } from 'node:fs';
import {
  assertSupabaseConfig,
  buildQuestionTemplateRows,
  buildStudyResults,
  createSchoolApi,
  parseDelimitedText,
  parseQuestionRows,
  toCsv,
  createSchoolClient,
  getErrorMessage,
  type SchoolApi,
  type UserRole,
} from '../packages/shared/src/index';

const ENV_FILE = 'apps/web/.env.local';
if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

const config = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL,
  publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
};

const results: { check: string; ok: boolean; detail: string }[] = [];

async function check(name: string, fn: () => Promise<string>) {
  try {
    results.push({ check: name, ok: true, detail: await fn() });
  } catch (error) {
    results.push({ check: name, ok: false, detail: getErrorMessage(error) });
  }
}

function expect(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function newApi(): SchoolApi {
  return createSchoolApi(createSchoolClient(config, { auth: { persistSession: false, autoRefreshToken: false } }));
}

async function loginAs(email: string, expectedRole: UserRole) {
  const api = newApi();
  const session = await api.auth.signIn({ email, password: process.env.SMOKE_PASSWORD ?? '' });
  const profile = await api.profiles.getById(session.user.id);
  expect(profile.role === expectedRole, `role ${profile.role}, harusnya ${expectedRole}`);
  return { api, profile };
}

async function main() {
  // Gagal cepat bila env tidak terbaca, agar tes tidak "lulus" karena alasan yang salah.
  assertSupabaseConfig(config);

  const accounts = {
    admin: process.env.SMOKE_ADMIN,
    teacher: process.env.SMOKE_TEACHER,
    student: process.env.SMOKE_STUDENT,
    parent: process.env.SMOKE_PARENT,
  };

  // ---------- Tanpa login ----------
  await check('anon: baca pengaturan sekolah', async () => {
    const settings = await newApi().settings.get();
    expect(settings !== null, 'school_settings kosong');
    return `${settings?.school_name} · ${settings?.academic_year} smt ${settings?.semester}`;
  });
  await check('anon: data siswa tertutup (RLS)', async () => {
    const rows = await newApi().profiles.listStudentsByClass('00000000-0000-0000-0000-000000000000');
    expect(rows.length === 0, 'anon bisa membaca profil');
    return 'tidak ada data yang bocor';
  });
  await check('login salah ditolak', async () => {
    try {
      await newApi().auth.signIn({ email: 'tidak-ada@contoh.id', password: 'salah-sandi' });
    } catch (error) {
      return getErrorMessage(error);
    }
    throw new Error('login salah malah berhasil');
  });

  // ---------- Siswa ----------
  let studentId: string | null = null;
  if (accounts.student) {
    await check('siswa: login, jadwal, tugas, absensi, nilai', async () => {
      const { api, profile } = await loginAs(accounts.student!, 'student');
      studentId = profile.id;
      const [schedules, assignments, attendances, grades, announcements] = await Promise.all([
        api.academic.listSchedules({ classId: profile.class_id }),
        api.assignments.list({ classId: profile.class_id }),
        api.attendances.listByStudent(profile.id),
        api.grades.listByStudent(profile.id),
        api.announcements.list(),
      ]);
      expect(announcements.every((item) => item.audience === 'all' || item.audience === 'student'), 'pengumuman audiens lain terlihat');
      return `${profile.full_name} (${profile.class?.name}) · jadwal ${schedules.length} · tugas ${assignments.length} · absensi ${attendances.length} · nilai ${grades.length} · pengumuman ${announcements.length}`;
    });
    await check('siswa: tidak bisa buat pengumuman (RLS)', async () => {
      const { api, profile } = await loginAs(accounts.student!, 'student');
      try {
        await api.announcements.create({ title: 'Tes siswa', content: 'Tidak boleh berhasil', audience: 'all', category: 'general' }, profile.id);
      } catch (error) {
        return getErrorMessage(error);
      }
      throw new Error('siswa berhasil membuat pengumuman');
    });
    await check('siswa: tidak bisa ubah role sendiri', async () => {
      // Pakai client mentah untuk mencoba update kolom terlarang secara langsung.
      const db = createSchoolClient(config, { auth: { persistSession: false } });
      const { data } = await db.auth.signInWithPassword({ email: accounts.student!, password: process.env.SMOKE_PASSWORD ?? '' });
      const userId = data.user?.id ?? '';
      await db.from('profiles').update({ role: 'admin' }).eq('id', userId);
      const after = await createSchoolApi(db).profiles.getById(userId);
      expect(after.role === 'student', 'role berubah!');
      return 'role tetap student';
    });
  }

  // ---------- Orang tua ----------
  if (accounts.parent) {
    await check('ortu: lihat data anak, bukan anak lain', async () => {
      const { api, profile } = await loginAs(accounts.parent!, 'parent');
      const children = await api.profiles.listChildren(profile.id);
      expect(children.length > 0, 'tidak ada anak tertaut');
      const child = children[0]!;
      const grades = await api.grades.listByStudent(child.id);
      expect(grades.length > 0, 'nilai anak kosong');
      const classmates = await api.profiles.listStudentsByClass(child.class_id ?? '');
      const other = classmates.find((item) => item.id !== child.id);
      const otherGrades = other ? await api.grades.listByStudent(other.id) : [];
      expect(otherGrades.length === 0, 'nilai siswa lain terlihat');
      return `anak: ${child.full_name} · nilai ${grades.length} · nilai siswa lain: tertutup`;
    });
  }

  // ---------- Guru ----------
  if (accounts.teacher) {
    await check('guru: jadwal mengajar & daftar siswa', async () => {
      const { api, profile } = await loginAs(accounts.teacher!, 'teacher');
      const schedules = await api.academic.listSchedules({ teacherId: profile.id });
      const classId = schedules[0]?.class_id;
      expect(Boolean(classId), 'guru belum punya jadwal');
      const students = await api.profiles.listStudentsByClass(classId!);
      return `${profile.full_name} · sesi ${schedules.length} · siswa di ${schedules[0]?.class?.name}: ${students.length}`;
    });
    await check('guru: buat & hapus pengumuman', async () => {
      const { api, profile } = await loginAs(accounts.teacher!, 'teacher');
      const title = `Tes otomatis ${Date.now()}`;
      await api.announcements.create({ title, content: 'Dibuat oleh smoke test, langsung dihapus.', audience: 'teacher', category: 'general' }, profile.id);
      const created = (await api.announcements.list()).find((item) => item.title === title);
      expect(Boolean(created), 'pengumuman tidak tersimpan');
      await api.announcements.remove(created!.id);
      const stillThere = (await api.announcements.list()).some((item) => item.title === title);
      expect(!stillThere, 'pengumuman gagal dihapus');
      return 'insert + delete OK';
    });
    await check('guru: baca nilai siswa', async () => {
      const { api } = await loginAs(accounts.teacher!, 'teacher');
      expect(studentId !== null, 'butuh akun siswa');
      const grades = await api.grades.listByStudent(studentId!);
      expect(grades.length > 0, 'nilai tidak terbaca');
      return `${grades.length} nilai`;
    });
  }

  // ---------- Admin ----------
  if (accounts.admin) {
    await check('admin: lihat semua kelas & mapel', async () => {
      const { api } = await loginAs(accounts.admin!, 'admin');
      const [classes, subjects] = await Promise.all([api.academic.listClasses(), api.academic.listSubjects()]);
      expect(classes.length > 0 && subjects.length > 0, 'data master kosong');
      return `kelas ${classes.length} · mapel ${subjects.length}`;
    });

    await check('admin: buat akun siswa → login → hapus', async () => {
      const { api } = await loginAs(accounts.admin!, 'admin');
      const [firstClass] = await api.academic.listClasses();
      const email = `smoke-${Date.now()}@contoh.id`;
      const password = `Tes-${Math.random().toString(36).slice(2, 10)}`;
      const id = await api.admin.createAccount({ email, password, fullName: 'Siswa Uji Otomatis', role: 'student', identityNumber: 'UJI-1', classId: firstClass?.id });
      try {
        const fresh = newApi();
        const session = await fresh.auth.signIn({ email, password });
        const profile = await fresh.profiles.getById(session.user.id);
        expect(profile.role === 'student' && profile.class_id === firstClass?.id, 'profil akun baru tidak sesuai');
        const accountsList = await api.admin.listAccounts('student');
        expect(accountsList.some((item) => item.id === id && item.email === email), 'akun tidak muncul di daftar admin');
      } finally {
        await api.admin.deleteAccount(id);
      }
      const after = await api.admin.listAccounts('student');
      expect(!after.some((item) => item.id === id), 'akun gagal dihapus');
      return 'buat, login, tampil di daftar, hapus: OK';
    });

    await check('admin: jenis penilaian, predikat, struktur, kalender', async () => {
      const { api } = await loginAs(accounts.admin!, 'admin');
      const [types, predicates, positions, events] = await Promise.all([
        api.academic.listAssessmentTypes(),
        api.academic.listGradePredicates(),
        api.school.listPositions(),
        api.school.listEvents(),
      ]);
      const head = positions.find((position) => !position.parent_id);
      expect(types.length >= 6 && predicates.length >= 4 && Boolean(head), 'data konfigurasi kurang');
      return `${types.map((type) => type.code).join('/')} · kepsek: ${head?.holder?.full_name ?? '-'} · agenda ${events.length}`;
    });

    await check('admin: pengumuman libur → otomatis masuk kalender', async () => {
      const { api, profile } = await loginAs(accounts.admin!, 'admin');
      const title = `Libur uji ${Date.now()}`;
      await api.announcements.create(
        { title, content: 'Pengumuman libur dari smoke test.', audience: 'all', category: 'holiday', holiday: { startDate: '2030-01-01', endDate: '2030-01-02' } },
        profile.id,
      );
      const announcement = (await api.announcements.list()).find((item) => item.title === title);
      const event = (await api.school.listEvents()).find((item) => item.title === title);
      expect(Boolean(announcement?.event_id) && event?.type === 'holiday', 'agenda libur tidak tercatat');
      await api.announcements.remove(announcement!.id);
      await api.school.removeEvent(event!.id);
      return 'pengumuman + kalender tercatat, lalu dibersihkan';
    });
  }

  if (accounts.teacher) {
    await check('guru: tidak bisa buat akun / pengumuman libur', async () => {
      const { api, profile } = await loginAs(accounts.teacher!, 'teacher');
      const denied: string[] = [];
      try {
        await api.admin.createAccount({ email: `x${Date.now()}@contoh.id`, password: 'password-uji', fullName: 'Tidak Boleh', role: 'admin' });
      } catch (error) {
        denied.push(`akun: ${getErrorMessage(error)}`);
      }
      try {
        await api.announcements.create(
          { title: 'Libur palsu', content: 'Tidak boleh berhasil dibuat.', audience: 'all', category: 'holiday', holiday: { startDate: '2030-02-01', endDate: '2030-02-01' } },
          profile.id,
        );
      } catch (error) {
        denied.push(`libur: ${getErrorMessage(error)}`);
      }
      expect(denied.length === 2, 'guru berhasil melakukan aksi admin');
      return denied.join(' | ');
    });
  }

  // ---------- KHS & rapor ----------
  if (accounts.parent) {
    await check('ortu: KHS berbobot & rapor terbit', async () => {
      const { api, profile } = await loginAs(accounts.parent!, 'parent');
      const child = (await api.profiles.listChildren(profile.id))[0]!;
      const settings = await api.settings.get();
      const period = { academicYear: settings!.academic_year, semester: settings!.semester };
      const [grades, subjects, types, predicates, report] = await Promise.all([
        api.grades.listByStudent(child.id, period),
        api.academic.listSubjects(),
        api.academic.listAssessmentTypes(),
        api.academic.listGradePredicates(),
        api.school.getReportCard(child.id, period.academicYear, period.semester),
      ]);
      const khs = buildStudyResults(grades, subjects, types, predicates);
      expect(khs.rows.length > 0, 'KHS kosong');
      expect(Boolean(report?.published_at), 'rapor terbit tidak terlihat');
      return `${khs.rows.length} mapel · rata-rata ${khs.overallAverage} (${khs.overallPredicate?.letter}) · rapor terbit`;
    });
  }

  if (accounts.student) {
    await check('siswa lain: rapor draft/tidak ada → tidak terlihat', async () => {
      const { api, profile } = await loginAs(accounts.student!, 'student');
      const settings = await api.settings.get();
      const card = await api.school.getReportCard(profile.id, settings!.academic_year, settings!.semester);
      return card?.published_at ? 'rapor siswa ini memang sudah terbit' : 'tidak ada rapor terbit (sesuai)';
    });
  }

  // ---------- Import soal (tanpa jaringan) ----------
  await check('import: template CSV & titik koma terbaca', async () => {
    const template = buildQuestionTemplateRows();
    const fromComma = parseQuestionRows(parseDelimitedText(toCsv(template)));
    const fromSemicolon = parseQuestionRows(parseDelimitedText(toCsv(template, ';')));
    const broken = parseQuestionRows([template[0]!, ['PG', 'Soal tanpa kunci', 'a', 'b', '', '', '', '', '1', '']]);
    expect(fromComma.errors.length === 0 && fromComma.questions.length === 5, 'template koma gagal');
    expect(fromSemicolon.questions.length === 5, 'template titik koma gagal');
    expect(broken.errors.length === 1 && broken.errors[0]!.row === 2, 'baris salah tidak terdeteksi');
    return `5 jenis soal OK · error terdeteksi di baris ${broken.errors[0]!.row}: ${broken.errors[0]!.message}`;
  });

  // ---------- Kuis / ujian online ----------
  if (accounts.student && accounts.teacher) {
    const student = await loginAs(accounts.student, 'student');
    const teacher = await loginAs(accounts.teacher, 'teacher');
    const exam = (await student.api.exams.listAssessments({ classId: student.profile.class_id })).find((item) => item.status === 'published');

    await check('ujian: siswa tidak bisa membaca soal / kunci langsung', async () => {
      const db = createSchoolClient(config, { auth: { persistSession: false } });
      await db.auth.signInWithPassword({ email: accounts.student!, password: process.env.SMOKE_PASSWORD ?? '' });
      const [questions, keys] = await Promise.all([db.from('questions').select('id'), db.from('question_keys').select('*')]);
      expect((questions.data ?? []).length === 0 && (keys.data ?? []).length === 0, 'soal/kunci bocor ke siswa');
      return 'tabel soal & kunci tertutup untuk siswa (0 baris)';
    });

    if (exam) {
      // Mulai dari kondisi bersih.
      const reset = async () => {
        const existing = (await teacher.api.exams.listAttempts(exam.id)).find((item) => item.student_id === student.profile.id);
        if (existing) await teacher.api.exams.resetAttempt(existing.id);
      };

      await check('ujian: mulai → jawab → kumpulkan → koreksi esai', async () => {
        await reset();
        const keys = new Map((await teacher.api.exams.listQuestions(exam.id)).map((question) => [question.id, question]));
        const attempt = await student.api.exams.startAttempt(exam.id);
        const questions = await student.api.exams.getAttemptQuestions(attempt.id);
        expect(questions.every((question) => !('explanation' in question)), 'data kunci ikut terkirim');
        for (const question of questions) {
          const key = keys.get(question.id)!;
          const answer = question.type === 'essay' ? ['Jawaban esai uji otomatis.'] : question.type === 'short_answer' ? [` ${key.answer[0]?.toUpperCase()} `] : key.answer;
          await student.api.exams.saveAnswer(attempt.id, question.id, answer);
        }
        const submitted = await student.api.exams.submitAttempt(attempt.id);
        expect(submitted.status === 'submitted' && submitted.needs_review, 'harus menunggu koreksi esai');
        const essay = questions.find((question) => question.type === 'essay');
        if (essay) await teacher.api.exams.gradeEssay(attempt.id, essay.id, essay.points);
        const final = (await teacher.api.exams.listAttempts(exam.id)).find((item) => item.id === attempt.id)!;
        expect(Number(final.score) === 100 && !final.needs_review, `nilai seharusnya 100, didapat ${final.score}`);
        return `${questions.length} soal (urutan acak) · otomatis ${submitted.earned_points}/${submitted.total_points} → setelah esai dinilai: ${final.score}`;
      });

      await check('ujian: pelanggaran melewati batas → otomatis dikumpulkan', async () => {
        await reset();
        const attempt = await student.api.exams.startAttempt(exam.id);
        let result = { violations: 0, max: exam.max_violations, submitted: false };
        for (let i = 0; i < exam.max_violations; i += 1) result = await student.api.exams.recordViolation(attempt.id, 'Uji otomatis');
        expect(result.submitted, 'tidak otomatis dikumpulkan');
        let blocked = false;
        try {
          await student.api.exams.saveAnswer(attempt.id, attempt.question_ids[0]!, ['A']);
        } catch {
          blocked = true;
        }
        expect(blocked, 'masih bisa menjawab setelah dikumpulkan');
        await reset(); // kembalikan agar siswa contoh bisa mencoba sendiri
        return `${result.violations}/${result.max} pelanggaran → dikumpulkan, jawaban terkunci`;
      });
    }

    await check('ujian: guru tidak bisa membuat Ujian resmi (khusus admin)', async () => {
      const [firstClass] = await teacher.api.academic.listClasses();
      const [firstSubject] = await teacher.api.academic.listSubjects();
      try {
        await teacher.api.exams.createAssessment(
          {
            kind: 'exam', status: 'draft', title: 'Ujian ilegal', classId: firstClass!.id, subjectId: firstSubject!.id,
            academicYear: '2026/2027', semester: 1, startAt: new Date().toISOString(), endAt: new Date(Date.now() + 3600_000).toISOString(),
            durationMinutes: 30, shuffleQuestions: true, shuffleOptions: true, maxViolations: 3, showScore: true,
          },
          teacher.profile.id,
        );
      } catch (error) {
        return getErrorMessage(error);
      }
      throw new Error('guru berhasil membuat ujian resmi');
    });
  }

  // ---------- Keuangan ----------
  if (accounts.admin && accounts.student && accounts.teacher) {
    await check('keuangan: admin ringkasan & buku kas', async () => {
      const { api } = await loginAs(accounts.admin!, 'admin');
      const summary = await api.finance.getSummary({ from: '2026-01-01', to: '2026-12-31' });
      const invoices = await api.finance.listInvoices({ status: 'outstanding' });
      return `masuk ${summary.income}, keluar ${summary.expense}, tunggakan ${summary.outstanding}, ${invoices.length} tagihan belum lunas`;
    });
    await check('keuangan: siswa hanya melihat tagihannya, guru tidak melihat tagihan', async () => {
      const student = await loginAs(accounts.student!, 'student');
      const own = await student.api.finance.listInvoices();
      expect(own.every((invoice) => invoice.student_id === student.profile.id), 'siswa melihat tagihan siswa lain');
      const teacher = await loginAs(accounts.teacher!, 'teacher');
      const leaked = await teacher.api.finance.listInvoices();
      expect(leaked.length === 0, `guru melihat ${leaked.length} tagihan`);
      return `${own.length} tagihan milik sendiri; guru 0`;
    });
    await check('keuangan: bayar melebihi sisa ditolak database', async () => {
      const { api } = await loginAs(accounts.admin!, 'admin');
      const [invoice] = await api.finance.listInvoices({ status: 'outstanding' });
      expect(Boolean(invoice), 'tidak ada tagihan belum lunas untuk dites');
      try {
        await api.finance.recordPayment({ invoiceId: invoice!.id, amount: 999_999_999, paidAt: '2026-11-28', method: 'cash' });
      } catch (error) {
        return getErrorMessage(error);
      }
      throw new Error('pembayaran berlebih diterima');
    });
    await check('akun: admin biasa tidak bisa membuat admin / memblokir', async () => {
      const { api } = await loginAs(accounts.admin!, 'admin');
      const messages: string[] = [];
      try {
        await api.admin.createAccount({ email: `x${Date.now()}@sekolah.test`, password: 'password123', fullName: 'Admin Ilegal', role: 'admin' });
        throw new Error('admin berhasil membuat admin');
      } catch (error) {
        messages.push(getErrorMessage(error));
      }
      try {
        await api.system.setBlocked(studentId ?? '00000000-0000-0000-0000-000000000004', true);
        throw new Error('admin berhasil memblokir');
      } catch (error) {
        messages.push(getErrorMessage(error));
      }
      expect(messages.every((message) => !message.includes('berhasil')), messages.join(' | '));
      return messages.join(' | ');
    });
  }

  const superadminEmail = process.env.SMOKE_SUPERADMIN;
  if (superadminEmail && accounts.student) {
    await check('super admin: blokir → login ditolak → buka blokir', async () => {
      const { api } = await loginAs(superadminEmail, 'superadmin');
      const student = await loginAs(accounts.student!, 'student');
      await api.system.setBlocked(student.profile.id, true, 'Tes otomatis');
      let blockedMessage = '';
      try {
        await newApi().auth.signIn({ email: accounts.student!, password: process.env.SMOKE_PASSWORD ?? '' });
      } catch (error) {
        blockedMessage = getErrorMessage(error);
      } finally {
        await api.system.setBlocked(student.profile.id, false);
      }
      expect(blockedMessage !== '', 'akun terblokir masih bisa login');
      await loginAs(accounts.student!, 'student'); // bisa login lagi setelah dibuka
      return `ditolak: "${blockedMessage}", lalu bisa login lagi`;
    });
    await check('super admin: log aktivitas terbaca', async () => {
      const { api } = await loginAs(superadminEmail, 'superadmin');
      const logs = await api.system.listAuditLogs(20);
      expect(logs.some((log) => log.action === 'block'), 'aksi blokir tidak tercatat');
      return `${logs.length} entri terbaru`;
    });
  }

  console.table(results);
  const failed = results.filter((result) => !result.ok).length;
  console.log(failed === 0 ? `SEMUA LULUS (${results.length})` : `${failed} GAGAL dari ${results.length}`);
  process.exit(failed === 0 ? 0 : 1);
}

void main();
