# Web Anotasi Heuristik UI

Web untuk mengumpulkan anotasi evaluasi heuristik Nielsen (H1–H10) pada screenshot antarmuka web, sebagai bagian dari penelitian skripsi.

Anotator login dengan email yang sudah didaftarkan peneliti, menilai tiap screenshot per heuristik (**Ada masalah / Aman / Nggak bisa dinilai**), lalu menandai area masalah langsung di gambar.

## Fitur

- Login tanpa password (magic link) khusus email yang terdaftar
- Halaman persetujuan dan panduan untuk anotator
- Urutan screen diacak berbeda untuk tiap anotator
- Penandaan area masalah (bounding box) di atas screenshot
- Simpan otomatis; jawaban terkunci setelah dikirim
- Pencatatan waktu kerja aktif per screen
- Keamanan berbasis Row Level Security: anotator hanya bisa melihat jawabannya sendiri

## Teknologi

- React + TypeScript + Vite
- Supabase (PostgreSQL, Auth, Storage)
- Cloudflare Pages (hosting)

## Struktur

```
src/
├── config/        isi instrumen yang bisa diubah tanpa menyentuh kode
│   ├── heuristics.ts    pertanyaan & penjelasan H1–H10 (+ INSTRUMENT_VERSION)
│   ├── instructions.ts  isi halaman Panduan
│   ├── consent.ts       teks persetujuan (+ CONSENT_VERSION)
│   ├── options.ts       label status, skala severity, aturan validasi
│   └── app.ts           judul, nama peneliti, kontak
├── components/    komponen UI
├── pages/         Login, Persetujuan, Panduan, Daftar screen, Anotasi
├── hooks/         autosave & pencatatan waktu
└── lib/           akses database, validasi, tipe data
supabase/
├── schema.sql     tabel, RLS, fungsi
├── seed.sql       contoh data
└── export.sql     query ekspor & pemantauan
scripts/
└── kesepakatan.py Cohen's kappa per heuristik
```

## Menjalankan di lokal

```bash
npm install
cp .env.example .env   # isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
npm run dev
```

Buka http://localhost:5173.

## Setup Supabase

1. Buat project baru, lalu jalankan `supabase/schema.sql` di SQL Editor.
2. Authentication → matikan **Allow new users to sign up**.
3. Storage → buat bucket publik `screens` dan unggah screenshot.
4. Tambahkan screen ke tabel `screens` dan email anotator ke tabel `annotators`. Buat juga akun anotator di Authentication → Users.
5. Tugaskan screen:

   ```sql
   select public.admin_assign_batch(1::smallint, array(select email from public.annotators where active));
   ```

6. Authentication → URL Configuration → isi **Site URL** dan **Redirect URLs** dengan alamat web.

## Deploy (Cloudflare Pages)

- Build command: `npm run build`
- Output directory: `dist`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

Setiap `git push` ke branch `main` otomatis memicu deploy ulang.

## Ekspor & analisis

Jalankan query di `supabase/export.sql` lewat SQL Editor, lalu unduh hasilnya sebagai CSV:

| Query | Isi |
|---|---|
| A | label per screen × anotator × heuristik |
| B | temuan beserta koordinat area |
| C | item yang tidak disepakati antar-anotator |
| D | progres & waktu kerja per anotator |
| E | proporsi jawaban "Nggak bisa dinilai" per anotator |

Menghitung kesepakatan antar-anotator:

```bash
python scripts/kesepakatan.py hasil_query_A.csv -o kesepakatan.csv
```

## Mengubah instrumen

Edit `src/config/heuristics.ts` dan naikkan `INSTRUMENT_VERSION`. Versi ini ikut tersimpan di setiap jawaban, sehingga data dari versi instrumen yang berbeda bisa dipisahkan saat analisis.