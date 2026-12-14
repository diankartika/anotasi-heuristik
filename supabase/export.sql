-- =====================================================================
-- Query ekspor & pemantauan. Jalankan satu per satu di SQL Editor,
-- lalu klik "Download CSV" pada hasilnya.
-- Hanya screen yang sudah dikirim (submitted) yang diikutkan.
-- =====================================================================

-- A. Label per heuristik (format panjang) — dasar untuk kappa & evaluasi model
select
  r.screen_id,
  s.source,
  s.is_gold,
  r.annotator_email,
  r.heuristic,
  r.status,
  (r.status = 'ada_masalah')::int as violation,
  count(f.id)                     as n_findings,
  max(f.severity)                 as max_severity,
  r.instrument_version
from public.heuristic_responses r
join public.assignments a using (annotator_email, screen_id)
join public.screens s on s.id = r.screen_id
left join public.findings f
  on f.annotator_email = r.annotator_email
 and f.screen_id = r.screen_id
 and f.heuristic = r.heuristic
where a.submitted_at is not null
group by r.screen_id, s.source, s.is_gold, r.annotator_email, r.heuristic, r.status, r.instrument_version
order by r.screen_id, r.heuristic, r.annotator_email;

-- B. Semua temuan (teks + bbox ternormalisasi)
select
  f.screen_id, f.annotator_email, f.heuristic, f.severity,
  f.element, f.problem,
  (f.bbox ->> 'x')::float as bbox_x,
  (f.bbox ->> 'y')::float as bbox_y,
  (f.bbox ->> 'w')::float as bbox_w,
  (f.bbox ->> 'h')::float as bbox_h,
  f.instrument_version
from public.findings f
join public.assignments a using (annotator_email, screen_id)
where a.submitted_at is not null
order by f.screen_id, f.heuristic, f.annotator_email;

-- C. Ketidaksepakatan antar-anotator (untuk adjudikasi)
select
  screen_id,
  heuristic,
  jsonb_object_agg(annotator_email, status) as status_per_annotator
from public.heuristic_responses r
join public.assignments a using (annotator_email, screen_id)
where a.submitted_at is not null
group by screen_id, heuristic
having count(distinct status) > 1
order by screen_id, heuristic;

-- D. Progres & waktu kerja per anotator (untuk pembayaran)
select
  an.email,
  an.display_name,
  count(a.*)                                     as assigned,
  count(a.submitted_at)                          as submitted,
  round(sum(a.active_ms) / 60000.0, 1)           as active_minutes,
  round(avg(a.active_ms) filter (where a.submitted_at is not null) / 60000.0, 1)
                                                 as avg_minutes_per_screen
from public.annotators an
left join public.assignments a on a.annotator_email = an.email
group by an.email, an.display_name
order by an.email;

-- E. Proporsi "Nggak bisa dinilai" per anotator (deteksi jalan pintas)
select
  annotator_email,
  round(avg((status = 'tidak_bisa_dinilai')::int) * 100, 1) as pct_tidak_bisa_dinilai,
  round(avg((status = 'ada_masalah')::int) * 100, 1)        as pct_ada_masalah
from public.heuristic_responses
group by annotator_email
order by annotator_email;
