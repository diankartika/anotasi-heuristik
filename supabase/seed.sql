-- =====================================================================
-- Contoh data. Ganti email, URL gambar, dan isi kartu konteks dengan data aslimu.
-- Jalankan setelah schema.sql.
-- =====================================================================

-- 1. Daftarkan email anotator (huruf kecil semua).
--    Jangan lupa: buat juga akun mereka di Authentication → Users → Add user / Invite.
insert into public.annotators (email, display_name) values
  ('diankartika487@gmail.com', 'Anotator 1'),
  ('poetridiantika@gmail.com', 'Anotator 2')
on conflict (email) do nothing;

-- 2. Daftarkan screen.
--    image_url bisa URL publik Supabase Storage, atau path di folder public/ aplikasi (mis. /screens/wikipedia.png).
insert into public.screens
  (id, image_url, title, page_description, capture_settings, user_goal, target_users, batch, source, is_gold)
values
  ('wikipedia-portal',
   'https://yvljcksarmsndxhjircs.supabase.co/storage/v1/object/public/screens/agoda-home.png',
   'Beranda portal Wikipedia',
   'Halaman portal wikipedia.org, tampilan desktop.',
   'Tangkapan satu halaman penuh. Bahasa English, belum login.',
   'Memilih edisi bahasa Wikipedia atau mencari artikel.',
   'Pengunjung umum dari berbagai negara dan bahasa.',
   1, 'own', true),
  ('agoda-home',
   'https://yvljcksarmsndxhjircs.supabase.co/storage/v1/object/public/screens/wikipedia-portal.png',
   'Beranda Agoda',
   'Halaman beranda agoda.com, tampilan desktop.',
   'Viewport pertama tanpa scroll, pop-up dibiarkan seperti saat halaman dibuka. Bahasa English, mata uang Rupiah, belum login.',
   'Mencari dan memesan penginapan atau perjalanan.',
   'Wisatawan dan pelancong umum.',
   1, 'own', false)
on conflict (id) do nothing;

-- 3. Tugaskan semua screen batch 1 ke kedua anotator (urutan acak per orang).
select public.admin_assign_batch(1::smallint, array['diankartika487@gmail.com', 'poetridiantika@gmail.com']);
