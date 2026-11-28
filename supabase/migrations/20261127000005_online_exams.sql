-- =====================================================================
-- Kuis, ulangan & ujian online (CBT)
--   * Kuis / ulangan harian dibuat guru; ujian (PTS/PAS) dibuat admin dan
--     soalnya disusun guru yang ditunjuk (author_id).
--   * Kunci jawaban disimpan terpisah (question_keys) dan TIDAK PERNAH bisa
--     dibaca siswa. Soal dikirim ke siswa hanya lewat fungsi get_attempt_questions.
--   * Urutan soal & opsi diacak per siswa di server. Penilaian otomatis di server.
--   * Siswa tidak bisa menulis tabel secara langsung; semua lewat fungsi (RPC).
-- =====================================================================

create type public.assessment_kind as enum ('quiz', 'daily_test', 'exam');
create type public.assessment_status as enum ('draft', 'published', 'closed');
create type public.question_type as enum ('single_choice', 'multiple_choice', 'true_false', 'short_answer', 'essay');
create type public.attempt_status as enum ('in_progress', 'submitted');

create table public.online_assessments (
  id uuid primary key default gen_random_uuid(),
  kind public.assessment_kind not null,
  status public.assessment_status not null default 'draft',
  title text not null check (char_length(title) between 3 and 200),
  instructions text,
  class_id uuid not null references public.classes (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,   -- guru penyusun soal
  created_by uuid references public.profiles (id) on delete set null,
  assessment_type_id uuid references public.assessment_types (id) on delete set null, -- untuk kirim ke nilai
  academic_year text not null,
  semester smallint not null check (semester in (1, 2)),
  start_at timestamptz not null,
  end_at timestamptz not null,
  duration_minutes integer not null check (duration_minutes between 1 and 600),
  questions_per_attempt integer check (questions_per_attempt > 0), -- null = semua soal
  shuffle_questions boolean not null default true,
  shuffle_options boolean not null default true,
  max_violations integer not null default 3 check (max_violations between 1 and 20),
  show_score boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at)
);
create index online_assessments_class_idx on public.online_assessments (class_id, start_at);
create index online_assessments_author_idx on public.online_assessments (author_id);
create trigger online_assessments_set_updated_at before update on public.online_assessments
  for each row execute function public.set_updated_at();

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.online_assessments (id) on delete cascade,
  type public.question_type not null,
  prompt text not null check (char_length(prompt) >= 1),
  options jsonb not null default '[]' check (jsonb_typeof(options) = 'array'), -- [{ "id": "A", "text": "..." }]
  points numeric(6, 2) not null default 1 check (points > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index questions_assessment_idx on public.questions (assessment_id, sort_order);

-- Kunci jawaban: PG ["A"], PG kompleks ["A","C"], benar/salah ["TRUE"], isian ["jawaban","alternatif"], esai [].
create table public.question_keys (
  question_id uuid primary key references public.questions (id) on delete cascade,
  answer jsonb not null default '[]' check (jsonb_typeof(answer) = 'array'),
  explanation text
);

create table public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.online_assessments (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  status public.attempt_status not null default 'in_progress',
  started_at timestamptz not null default now(),
  deadline_at timestamptz not null,
  submitted_at timestamptz,
  question_ids uuid[] not null,                       -- urutan soal milik siswa ini
  option_orders jsonb not null default '{}',          -- { questionId: ["C","A","D","B"] }
  violations integer not null default 0,
  violation_log jsonb not null default '[]',
  total_points numeric(8, 2) not null default 0,
  earned_points numeric(8, 2),
  score numeric(5, 2),
  needs_review boolean not null default false,        -- ada esai yang belum dinilai
  unique (assessment_id, student_id)
);
create index exam_attempts_student_idx on public.exam_attempts (student_id);

create table public.attempt_answers (
  attempt_id uuid not null references public.exam_attempts (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  answer jsonb not null default '[]' check (jsonb_typeof(answer) = 'array'),
  is_correct boolean,
  points_awarded numeric(6, 2),
  updated_at timestamptz not null default now(),
  primary key (attempt_id, question_id)
);

-- Nilai hasil ujian online bisa dikirim ke tabel nilai (KHS / rapor) tanpa duplikat.
alter table public.grades
  add column online_assessment_id uuid references public.online_assessments (id) on delete set null,
  add constraint grades_student_online_assessment_key unique (student_id, online_assessment_id);

-- =====================================================================
-- Helper hak akses
-- =====================================================================
create or replace function public.can_edit_assessment(p_assessment_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_admin() or exists (
    select 1 from public.online_assessments a
    where a.id = p_assessment_id and (a.author_id = auth.uid() or a.created_by = auth.uid())
  );
$$;

create or replace function public.can_edit_question(p_question_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.questions q where q.id = p_question_id and public.can_edit_assessment(q.assessment_id)
  );
$$;

create or replace function public.can_view_attempt(p_attempt_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.exam_attempts t
    where t.id = p_attempt_id and (t.student_id = auth.uid() or public.can_view_student(t.student_id))
  );
$$;

-- =====================================================================
-- RLS
-- =====================================================================
alter table public.online_assessments enable row level security;
alter table public.questions enable row level security;
alter table public.question_keys enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.attempt_answers enable row level security;

create policy "online_assessments_select" on public.online_assessments for select to authenticated
  using ((select public.is_staff()) or (status <> 'draft' and public.can_view_class(class_id)));
create policy "online_assessments_insert" on public.online_assessments for insert to authenticated
  with check (
    (select public.is_staff()) and created_by = (select auth.uid())
    and (kind <> 'exam' or (select public.is_admin()))
  );
create policy "online_assessments_update" on public.online_assessments for update to authenticated
  using ((select public.is_admin()) or created_by = (select auth.uid()))
  with check (((select public.is_admin()) or created_by = (select auth.uid())) and (kind <> 'exam' or (select public.is_admin())));
create policy "online_assessments_delete" on public.online_assessments for delete to authenticated
  using ((select public.is_admin()) or created_by = (select auth.uid()));

-- Soal & kunci hanya untuk admin, pembuat, dan guru penyusun. Siswa lewat RPC.
create policy "questions_editor_all" on public.questions for all to authenticated
  using (public.can_edit_assessment(assessment_id)) with check (public.can_edit_assessment(assessment_id));
create policy "question_keys_editor_all" on public.question_keys for all to authenticated
  using (public.can_edit_question(question_id)) with check (public.can_edit_question(question_id));

create policy "exam_attempts_select" on public.exam_attempts for select to authenticated
  using (student_id = (select auth.uid()) or public.can_view_student(student_id));
-- Reset sesi (izinkan siswa mengulang) oleh admin / pembuat ujian.
create policy "exam_attempts_delete_editor" on public.exam_attempts for delete to authenticated
  using (public.can_edit_assessment(assessment_id));

create policy "attempt_answers_select" on public.attempt_answers for select to authenticated
  using (public.can_view_attempt(attempt_id));

-- =====================================================================
-- Penilaian (internal)
-- =====================================================================
create or replace function public.normalize_answer(p_text text)
returns text language sql immutable set search_path = '' as $$
  select lower(regexp_replace(trim(coalesce(p_text, '')), '\s+', ' ', 'g'));
$$;

create or replace function public.is_answer_correct(p_type public.question_type, p_key jsonb, p_answer jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select case p_type
    when 'single_choice' then jsonb_array_length(p_answer) = 1 and p_answer ->> 0 = p_key ->> 0
    when 'true_false' then jsonb_array_length(p_answer) = 1 and upper(p_answer ->> 0) = upper(p_key ->> 0)
    when 'multiple_choice' then
      jsonb_array_length(p_answer) > 0
      and (select array_agg(x order by x) from jsonb_array_elements_text(p_answer) x)
        = (select array_agg(x order by x) from jsonb_array_elements_text(p_key) x)
    when 'short_answer' then exists (
      select 1 from jsonb_array_elements_text(p_key) k
      where public.normalize_answer(k) = public.normalize_answer(p_answer ->> 0) and public.normalize_answer(k) <> ''
    )
    else null
  end;
$$;

create or replace function public.recalculate_attempt(p_attempt_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_earned numeric;
  v_total numeric;
  v_review boolean;
begin
  select coalesce(sum(aa.points_awarded), 0),
         bool_or(q.type = 'essay' and aa.points_awarded is null)
  into v_earned, v_review
  from public.attempt_answers aa
  join public.questions q on q.id = aa.question_id
  where aa.attempt_id = p_attempt_id;

  select total_points into v_total from public.exam_attempts where id = p_attempt_id;

  update public.exam_attempts
  set earned_points = v_earned,
      needs_review = coalesce(v_review, false),
      score = case when v_total > 0 then round(100 * v_earned / v_total, 2) else 0 end
  where id = p_attempt_id;
end;
$$;

create or replace function public.finalize_attempt(p_attempt_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r record;
  v_ok boolean;
begin
  for r in
    select aa.question_id, aa.answer, q.type, q.points, coalesce(k.answer, '[]'::jsonb) as key
    from public.attempt_answers aa
    join public.questions q on q.id = aa.question_id
    left join public.question_keys k on k.question_id = q.id
    where aa.attempt_id = p_attempt_id
  loop
    if r.type = 'essay' then
      -- Esai kosong langsung 0; esai berisi menunggu dinilai guru.
      if public.normalize_answer(r.answer ->> 0) = '' then
        update public.attempt_answers set points_awarded = 0, is_correct = false
        where attempt_id = p_attempt_id and question_id = r.question_id;
      end if;
    else
      v_ok := coalesce(public.is_answer_correct(r.type, r.key, r.answer), false);
      update public.attempt_answers
      set is_correct = v_ok, points_awarded = case when v_ok then r.points else 0 end
      where attempt_id = p_attempt_id and question_id = r.question_id;
    end if;
  end loop;

  update public.exam_attempts
  set status = 'submitted', submitted_at = coalesce(submitted_at, now())
  where id = p_attempt_id;

  perform public.recalculate_attempt(p_attempt_id);
end;
$$;

-- =====================================================================
-- RPC untuk siswa
-- =====================================================================
create or replace function public.start_exam(p_assessment_id uuid)
returns public.exam_attempts language plpgsql security definer set search_path = '' as $$
declare
  a public.online_assessments;
  att public.exam_attempts;
  v_student public.profiles;
  v_ids uuid[];
  v_orders jsonb;
  v_total numeric;
begin
  select * into a from public.online_assessments where id = p_assessment_id;
  if not found or a.status <> 'published' then
    raise exception 'Ujian tidak tersedia.';
  end if;

  select * into v_student from public.profiles where id = auth.uid();
  if v_student.role is distinct from 'student' then
    raise exception 'Hanya siswa yang dapat mengerjakan.' using errcode = '42501';
  end if;
  if v_student.class_id is distinct from a.class_id then
    raise exception 'Ujian ini bukan untuk kelas Anda.' using errcode = '42501';
  end if;

  -- Sudah pernah mulai: lanjutkan (atau tutup bila waktunya habis).
  select * into att from public.exam_attempts where assessment_id = a.id and student_id = auth.uid();
  if found then
    if att.status = 'in_progress' and now() > att.deadline_at then
      perform public.finalize_attempt(att.id);
      select * into att from public.exam_attempts where id = att.id;
    end if;
    return att;
  end if;

  if now() < a.start_at then raise exception 'Ujian belum dimulai.'; end if;
  if now() > a.end_at then raise exception 'Waktu pengerjaan sudah berakhir.'; end if;

  -- Ambil soal (acak bila diminta / bila hanya sebagian soal yang dipakai).
  with picked as (
    select q.id, q.sort_order, q.created_at
    from public.questions q
    where q.assessment_id = a.id
    order by case when a.questions_per_attempt is not null then random() else 0 end, q.sort_order, q.created_at
    limit coalesce(a.questions_per_attempt, 2147483647)
  )
  select case when a.shuffle_questions
              then array_agg(id order by random())
              else array_agg(id order by sort_order, created_at) end
  into v_ids
  from picked;

  if v_ids is null then raise exception 'Soal belum tersedia. Hubungi guru.'; end if;

  -- Urutan opsi per soal (diacak untuk pilihan ganda bila diminta).
  select coalesce(jsonb_object_agg(q.id::text, (
           select coalesce(jsonb_agg(o.value ->> 'id' order by
             case when a.shuffle_options and q.type in ('single_choice', 'multiple_choice') then random() else o.ordinality::float8 end), '[]'::jsonb)
           from jsonb_array_elements(q.options) with ordinality as o(value, ordinality)
         )), '{}'::jsonb),
         sum(q.points)
  into v_orders, v_total
  from public.questions q
  where q.id = any (v_ids);

  insert into public.exam_attempts (assessment_id, student_id, deadline_at, question_ids, option_orders, total_points)
  values (a.id, auth.uid(), least(now() + make_interval(mins => a.duration_minutes), a.end_at), v_ids, v_orders, v_total)
  returning * into att;

  insert into public.attempt_answers (attempt_id, question_id)
  select att.id, unnest(v_ids);

  return att;
end;
$$;

-- Soal untuk sesi siswa (tanpa kunci), sesuai urutan acak miliknya.
create or replace function public.get_attempt_questions(p_attempt_id uuid)
returns table (question_no integer, question_id uuid, question_type public.question_type, prompt text, options jsonb, points numeric, answer jsonb)
language plpgsql stable security definer set search_path = '' as $$
declare
  att public.exam_attempts;
begin
  select * into att from public.exam_attempts where id = p_attempt_id;
  if not found or (att.student_id <> auth.uid() and not public.can_edit_assessment(att.assessment_id)) then
    raise exception 'Sesi ujian tidak ditemukan.' using errcode = '42501';
  end if;

  return query
  select t.pos::integer,
         q.id,
         q.type,
         q.prompt,
         coalesce((
           select jsonb_agg(opt.value order by ord.pos)
           from jsonb_array_elements(q.options) as opt(value)
           join jsonb_array_elements_text(coalesce(att.option_orders -> (q.id::text), '[]'::jsonb)) with ordinality as ord(option_id, pos)
             on ord.option_id = opt.value ->> 'id'
         ), '[]'::jsonb),
         q.points,
         coalesce(aa.answer, '[]'::jsonb)
  from unnest(att.question_ids) with ordinality as t(qid, pos)
  join public.questions q on q.id = t.qid
  left join public.attempt_answers aa on aa.attempt_id = att.id and aa.question_id = q.id
  order by t.pos;
end;
$$;

create or replace function public.save_answer(p_attempt_id uuid, p_question_id uuid, p_answer jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  att public.exam_attempts;
begin
  select * into att from public.exam_attempts where id = p_attempt_id and student_id = auth.uid();
  if not found then raise exception 'Sesi ujian tidak ditemukan.' using errcode = '42501'; end if;
  if att.status <> 'in_progress' then raise exception 'Ujian sudah dikumpulkan.'; end if;
  if now() > att.deadline_at + interval '30 seconds' then
    perform public.finalize_attempt(att.id);
    raise exception 'Waktu habis. Jawaban sudah dikumpulkan otomatis.';
  end if;
  if not (p_question_id = any (att.question_ids)) then raise exception 'Soal tidak termasuk ujian ini.'; end if;
  if jsonb_typeof(p_answer) <> 'array' or length(p_answer::text) > 20000 then raise exception 'Format jawaban tidak valid.'; end if;

  update public.attempt_answers set answer = p_answer, updated_at = now()
  where attempt_id = p_attempt_id and question_id = p_question_id;
end;
$$;

-- Catat pelanggaran (keluar aplikasi / pindah tab). Melewati batas = dikumpulkan otomatis.
create or replace function public.record_violation(p_attempt_id uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  att public.exam_attempts;
  v_max integer;
begin
  select * into att from public.exam_attempts where id = p_attempt_id and student_id = auth.uid();
  if not found then raise exception 'Sesi ujian tidak ditemukan.' using errcode = '42501'; end if;
  select max_violations into v_max from public.online_assessments where id = att.assessment_id;

  if att.status = 'in_progress' then
    update public.exam_attempts
    set violations = violations + 1,
        violation_log = violation_log || jsonb_build_object('at', now(), 'reason', left(coalesce(p_reason, '-'), 100))
    where id = p_attempt_id
    returning * into att;

    if att.violations >= v_max then
      perform public.finalize_attempt(att.id);
      select * into att from public.exam_attempts where id = att.id;
    end if;
  end if;

  return jsonb_build_object('violations', att.violations, 'max', v_max, 'submitted', att.status = 'submitted');
end;
$$;

create or replace function public.submit_exam(p_attempt_id uuid)
returns public.exam_attempts language plpgsql security definer set search_path = '' as $$
declare
  att public.exam_attempts;
begin
  select * into att from public.exam_attempts where id = p_attempt_id and student_id = auth.uid();
  if not found then raise exception 'Sesi ujian tidak ditemukan.' using errcode = '42501'; end if;
  if att.status = 'in_progress' then
    perform public.finalize_attempt(att.id);
    select * into att from public.exam_attempts where id = att.id;
  end if;
  return att;
end;
$$;

-- =====================================================================
-- RPC untuk guru / admin
-- =====================================================================
create or replace function public.grade_essay(p_attempt_id uuid, p_question_id uuid, p_points numeric)
returns void language plpgsql security definer set search_path = '' as $$
declare
  att public.exam_attempts;
  v_max numeric;
begin
  select * into att from public.exam_attempts where id = p_attempt_id;
  if not found or not public.can_edit_assessment(att.assessment_id) then
    raise exception 'Anda tidak memiliki akses untuk menilai.' using errcode = '42501';
  end if;
  select points into v_max from public.questions where id = p_question_id;
  if p_points is null or p_points < 0 or p_points > v_max then
    raise exception 'Nilai harus 0 - %.', v_max;
  end if;
  update public.attempt_answers set points_awarded = p_points, is_correct = p_points > 0
  where attempt_id = p_attempt_id and question_id = p_question_id;
  perform public.recalculate_attempt(p_attempt_id);
end;
$$;

-- Tutup sesi yang melewati batas waktu tetapi belum dikumpulkan siswa.
create or replace function public.close_expired_attempts(p_assessment_id uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  r record;
  v_count integer := 0;
begin
  if not (public.is_staff()) then
    raise exception 'Akses ditolak.' using errcode = '42501';
  end if;
  for r in
    select id from public.exam_attempts
    where assessment_id = p_assessment_id and status = 'in_progress' and deadline_at < now()
  loop
    perform public.finalize_attempt(r.id);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- Hak eksekusi: fungsi internal tidak bisa dipanggil langsung oleh klien.
revoke execute on function public.recalculate_attempt(uuid) from public, anon, authenticated;
revoke execute on function public.finalize_attempt(uuid) from public, anon, authenticated;
revoke execute on function public.start_exam(uuid) from public, anon;
revoke execute on function public.get_attempt_questions(uuid) from public, anon;
revoke execute on function public.save_answer(uuid, uuid, jsonb) from public, anon;
revoke execute on function public.record_violation(uuid, text) from public, anon;
revoke execute on function public.submit_exam(uuid) from public, anon;
revoke execute on function public.grade_essay(uuid, uuid, numeric) from public, anon;
revoke execute on function public.close_expired_attempts(uuid) from public, anon;
grant execute on function public.start_exam(uuid) to authenticated;
grant execute on function public.get_attempt_questions(uuid) to authenticated;
grant execute on function public.save_answer(uuid, uuid, jsonb) to authenticated;
grant execute on function public.record_violation(uuid, text) to authenticated;
grant execute on function public.submit_exam(uuid) to authenticated;
grant execute on function public.grade_essay(uuid, uuid, numeric) to authenticated;
grant execute on function public.close_expired_attempts(uuid) to authenticated;
