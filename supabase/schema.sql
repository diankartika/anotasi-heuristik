-- =====================================================================
-- Skema database web anotasi heuristik Nielsen
-- Jalankan sekali di Supabase: Dashboard → SQL Editor → New query → Run.
-- Aman dijalankan ulang di project baru (bukan untuk migrasi data lama).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Tabel
-- ---------------------------------------------------------------------

-- Daftar email anotator yang diizinkan (allowlist).
create table if not exists public.annotators (
  email         text primary key check (email = lower(email)),
  display_name  text,
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);

-- Screenshot yang akan dinilai.
-- Kolom `source` dan `is_gold` sengaja disembunyikan dari anotator (lihat bagian 4).
create table if not exists public.screens (
  id                text primary key,
  image_url         text not null,
  title             text not null,
  page_description  text,   -- kartu konteks: halaman apa ini
  capture_settings  text,   -- kartu konteks: bahasa, mata uang, status login, cara tangkap
  user_goal         text,   -- kartu konteks: tujuan utama pengguna
  target_users      text,   -- kartu konteks: siapa penggunanya
  batch             smallint not null default 1,
  source            text,   -- asal data (mis. Farias, own) — tidak terlihat anotator
  is_gold           boolean not null default false, -- gold screen — tidak terlihat anotator
  created_at        timestamptz not null default now()
);

-- Screen mana yang dikerjakan siapa, dengan urutan acak per anotator.
create table if not exists public.assignments (
  annotator_email text not null references public.annotators(email) on delete cascade,
  screen_id       text not null references public.screens(id) on delete cascade,
  order_idx       integer not null,
  started_at      timestamptz,
  submitted_at    timestamptz,
  active_ms       bigint not null default 0,  -- waktu aktif (tab terlihat), untuk analisis & pembayaran
  primary key (annotator_email, screen_id)
);

-- Persetujuan (informed consent) anotator.
create table if not exists public.consents (
  annotator_email text primary key references public.annotators(email) on delete cascade,
  consent_version text not null,
  consented_at    timestamptz not null default now()
);

-- Status per heuristik: satu baris per anotator × screen × heuristik.
create table if not exists public.heuristic_responses (
  annotator_email    text not null,
  screen_id          text not null,
  heuristic          smallint not null check (heuristic between 1 and 10),
  status             text not null check (status in ('ada_masalah', 'aman', 'tidak_bisa_dinilai')),
  instrument_version text not null,
  updated_at         timestamptz not null default now(),
  primary key (annotator_email, screen_id, heuristic),
  foreign key (annotator_email, screen_id)
    references public.assignments(annotator_email, screen_id) on delete cascade
);

-- Temuan masalah (hanya untuk status 'ada_masalah').
-- bbox disimpan ternormalisasi 0–1 terhadap ukuran gambar: {"x":..,"y":..,"w":..,"h":..}
create table if not exists public.findings (
  id                 uuid primary key default gen_random_uuid(),
  annotator_email    text not null,
  screen_id          text not null,
  heuristic          smallint not null check (heuristic between 1 and 10),
  bbox               jsonb,
  element            text not null default '',
  problem            text not null default '',
  severity           smallint check (severity between 1 and 4),
  instrument_version text not null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  foreign key (annotator_email, screen_id)
    references public.assignments(annotator_email, screen_id) on delete cascade
);

create index if not exists findings_screen_idx on public.findings (annotator_email, screen_id, heuristic);

-- updated_at otomatis
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists heuristic_responses_touch on public.heuristic_responses;
create trigger heuristic_responses_touch before update on public.heuristic_responses
  for each row execute function public.touch_updated_at();

drop trigger if exists findings_touch on public.findings;
create trigger findings_touch before update on public.findings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 2. Fungsi bantu
-- ---------------------------------------------------------------------

-- Email anotator yang sedang login, HANYA jika terdaftar dan aktif. Selain itu null.
create or replace function public.current_annotator_email()
returns text
language sql stable security definer
set search_path = public
as $$
  select a.email
  from public.annotators a
  where a.active
    and a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

-- Boleh mengubah jawaban untuk screen ini? (ditugaskan dan belum dikirim)
create or replace function public.can_edit_screen(p_screen_id text)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.assignments
    where annotator_email = public.current_annotator_email()
      and screen_id = p_screen_id
      and submitted_at is null
  )
$$;

-- Tandai screen mulai dikerjakan (sekali saja).
create or replace function public.start_screen(p_screen_id text)
returns void
language sql volatile security definer
set search_path = public
as $$
  update public.assignments
  set started_at = coalesce(started_at, now())
  where annotator_email = public.current_annotator_email()
    and screen_id = p_screen_id
$$;

-- Tambah waktu aktif. Dipotong 0–120 detik per panggilan supaya data tidak aneh.
create or replace function public.add_active_time(p_screen_id text, p_ms bigint)
returns void
language sql volatile security definer
set search_path = public
as $$
  update public.assignments
  set active_ms = active_ms + least(greatest(coalesce(p_ms, 0), 0), 120000)
  where annotator_email = public.current_annotator_email()
    and screen_id = p_screen_id
    and submitted_at is null
$$;

-- Kirim screen. Ditolak kalau belum lengkap. Setelah dikirim, jawaban terkunci.
create or replace function public.submit_screen(p_screen_id text, p_ms bigint default 0)
returns void
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_email text := public.current_annotator_email();
  v_answered int;
  v_missing_findings int;
  v_incomplete_findings int;
begin
  if v_email is null then
    raise exception 'Email belum terdaftar sebagai anotator';
  end if;

  if not public.can_edit_screen(p_screen_id) then
    raise exception 'Screen tidak ditugaskan atau sudah dikirim';
  end if;

  select count(*) into v_answered
  from public.heuristic_responses
  where annotator_email = v_email and screen_id = p_screen_id;

  if v_answered < 10 then
    raise exception 'Masih ada heuristik yang belum dinilai (% dari 10)', v_answered;
  end if;

  select count(*) into v_missing_findings
  from public.heuristic_responses r
  where r.annotator_email = v_email and r.screen_id = p_screen_id
    and r.status = 'ada_masalah'
    and not exists (
      select 1 from public.findings f
      where f.annotator_email = r.annotator_email
        and f.screen_id = r.screen_id
        and f.heuristic = r.heuristic
    );

  if v_missing_findings > 0 then
    raise exception 'Ada heuristik berstatus "Ada masalah" tanpa temuan';
  end if;

  select count(*) into v_incomplete_findings
  from public.findings f
  where f.annotator_email = v_email and f.screen_id = p_screen_id
    and (btrim(f.element) = '' or btrim(f.problem) = '' or f.severity is null);

  if v_incomplete_findings > 0 then
    raise exception 'Ada temuan yang belum lengkap (elemen, masalah, atau severity)';
  end if;

  update public.assignments
  set submitted_at = now(),
      started_at   = coalesce(started_at, now()),
      active_ms    = active_ms + least(greatest(coalesce(p_ms, 0), 0), 120000)
  where annotator_email = v_email and screen_id = p_screen_id;
end;
$$;

-- Khusus admin (dijalankan dari SQL Editor): tugaskan semua screen di satu batch
-- ke beberapa anotator, dengan urutan acak yang berbeda untuk tiap anotator.
create or replace function public.admin_assign_batch(p_batch smallint, p_emails text[])
returns integer
language plpgsql volatile
set search_path = public
as $$
declare
  v_email text;
  v_start integer;
  v_count integer := 0;
  v_rows integer;
begin
  foreach v_email in array p_emails loop
    v_email := lower(v_email);
    select coalesce(max(order_idx), 0) into v_start
    from public.assignments where annotator_email = v_email;

    insert into public.assignments (annotator_email, screen_id, order_idx)
    select v_email, s.id, v_start + row_number() over (order by random())
    from public.screens s
    where s.batch = p_batch
      and not exists (
        select 1 from public.assignments a
        where a.annotator_email = v_email and a.screen_id = s.id
      );

    get diagnostics v_rows = row_count;
    v_count := v_count + v_rows;
  end loop;
  return v_count;
end;
$$;

-- Fungsi bisa dipanggil siapa saja secara default. Batasi:
revoke execute on function public.current_annotator_email() from public, anon;
revoke execute on function public.can_edit_screen(text) from public, anon;
revoke execute on function public.start_screen(text) from public, anon;
revoke execute on function public.add_active_time(text, bigint) from public, anon;
revoke execute on function public.submit_screen(text, bigint) from public, anon;
revoke execute on function public.admin_assign_batch(smallint, text[]) from public, anon, authenticated;

grant execute on function public.current_annotator_email() to authenticated;
grant execute on function public.can_edit_screen(text) to authenticated;
grant execute on function public.start_screen(text) to authenticated;
grant execute on function public.add_active_time(text, bigint) to authenticated;
grant execute on function public.submit_screen(text, bigint) to authenticated;

-- ---------------------------------------------------------------------
-- 3. Row Level Security
-- ---------------------------------------------------------------------

alter table public.annotators          enable row level security;
alter table public.screens             enable row level security;
alter table public.assignments         enable row level security;
alter table public.consents            enable row level security;
alter table public.heuristic_responses enable row level security;
alter table public.findings            enable row level security;

-- annotators: hanya bisa melihat dirinya sendiri
drop policy if exists annotators_select_self on public.annotators;
create policy annotators_select_self on public.annotators
  for select to authenticated
  using (email = public.current_annotator_email());

-- screens: hanya screen yang ditugaskan
drop policy if exists screens_select_assigned on public.screens;
create policy screens_select_assigned on public.screens
  for select to authenticated
  using (exists (
    select 1 from public.assignments a
    where a.screen_id = screens.id
      and a.annotator_email = public.current_annotator_email()
  ));

-- assignments: hanya milik sendiri; perubahan lewat fungsi start/add/submit
drop policy if exists assignments_select_own on public.assignments;
create policy assignments_select_own on public.assignments
  for select to authenticated
  using (annotator_email = public.current_annotator_email());

-- consents
drop policy if exists consents_select_own on public.consents;
create policy consents_select_own on public.consents
  for select to authenticated
  using (annotator_email = public.current_annotator_email());

drop policy if exists consents_insert_own on public.consents;
create policy consents_insert_own on public.consents
  for insert to authenticated
  with check (annotator_email = public.current_annotator_email());

-- heuristic_responses
drop policy if exists responses_select_own on public.heuristic_responses;
create policy responses_select_own on public.heuristic_responses
  for select to authenticated
  using (annotator_email = public.current_annotator_email());

drop policy if exists responses_insert_own on public.heuristic_responses;
create policy responses_insert_own on public.heuristic_responses
  for insert to authenticated
  with check (annotator_email = public.current_annotator_email()
              and public.can_edit_screen(screen_id));

drop policy if exists responses_update_own on public.heuristic_responses;
create policy responses_update_own on public.heuristic_responses
  for update to authenticated
  using (annotator_email = public.current_annotator_email()
         and public.can_edit_screen(screen_id))
  with check (annotator_email = public.current_annotator_email()
              and public.can_edit_screen(screen_id));

drop policy if exists responses_delete_own on public.heuristic_responses;
create policy responses_delete_own on public.heuristic_responses
  for delete to authenticated
  using (annotator_email = public.current_annotator_email()
         and public.can_edit_screen(screen_id));

-- findings
drop policy if exists findings_select_own on public.findings;
create policy findings_select_own on public.findings
  for select to authenticated
  using (annotator_email = public.current_annotator_email());

drop policy if exists findings_insert_own on public.findings;
create policy findings_insert_own on public.findings
  for insert to authenticated
  with check (annotator_email = public.current_annotator_email()
              and public.can_edit_screen(screen_id));

drop policy if exists findings_update_own on public.findings;
create policy findings_update_own on public.findings
  for update to authenticated
  using (annotator_email = public.current_annotator_email()
         and public.can_edit_screen(screen_id))
  with check (annotator_email = public.current_annotator_email()
              and public.can_edit_screen(screen_id));

drop policy if exists findings_delete_own on public.findings;
create policy findings_delete_own on public.findings
  for delete to authenticated
  using (annotator_email = public.current_annotator_email()
         and public.can_edit_screen(screen_id));

-- ---------------------------------------------------------------------
-- 4. Hak akses tabel & kolom
-- ---------------------------------------------------------------------
-- Pengunjung tanpa login (anon) tidak boleh menyentuh apa pun.
revoke all on public.annotators, public.screens, public.assignments,
              public.consents, public.heuristic_responses, public.findings
  from anon;

-- Anotator hanya boleh melihat kolom screen tertentu.
-- Akibatnya, dari aplikasi JANGAN pakai select('*') pada tabel screens.
revoke all on public.screens from authenticated;
grant select (id, image_url, title, page_description, capture_settings,
              user_goal, target_users, batch)
  on public.screens to authenticated;

revoke all on public.annotators, public.assignments from authenticated;
grant select on public.annotators, public.assignments to authenticated;

revoke all on public.consents from authenticated;
grant select, insert on public.consents to authenticated;

revoke all on public.heuristic_responses, public.findings from authenticated;
grant select, insert, update, delete on public.heuristic_responses, public.findings to authenticated;
