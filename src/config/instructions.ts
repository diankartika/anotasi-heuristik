/**
 * Isi halaman "Panduan" (dibaca sekali sebelum mulai, bisa dibuka lagi kapan saja).
 * Penjelasan per heuristik diambil otomatis dari heuristics.ts.
 */

export interface GuideSection {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

export const GUIDE_INTRO =
  'Kamu akan melihat beberapa screenshot halaman web. Untuk tiap screenshot, nilai 10 aspek kegunaan (H1–H10). Satu screenshot biasanya selesai dalam beberapa menit.';

export const GUIDE_SECTIONS: GuideSection[] = [
  {
    title: 'Cara ngisi',
    bullets: [
      'Baca dulu kartu konteks di atas tiap screenshot: halaman apa, untuk siapa, dan pengaturan apa yang dipakai saat diambil.',
      'Untuk tiap H, pilih salah satu: Ada masalah, Aman, atau Nggak bisa dinilai.',
      'Kalau pilih Ada masalah: klik "Tandai area", tarik kotak di gambar, lalu isi elemen apa yang bermasalah, kenapa itu masalah, dan severity-nya.',
      'Satu H boleh punya lebih dari satu temuan.',
      'Jawaban tersimpan otomatis. Kalau sudah lengkap, klik "Kirim & lanjut". Setelah dikirim, jawaban nggak bisa diubah lagi.',
    ],
  },
  {
    title: 'Aturan penting',
    bullets: [
      'Nilai hanya yang kelihatan di gambar. Jangan menebak apa yang terjadi setelah diklik.',
      'Nilai layar persis seperti di gambar, termasuk pop-up yang sedang tampil.',
      'Bahasa dan mata uang yang disebut di kartu konteks bukan masalah. Itu pengaturan saat screenshot diambil.',
      'Selera pribadi (warna kurang suka, gaya terkesan jadul) bukan masalah.',
      'Kerjakan sendiri. Jangan berdiskusi dengan anotator lain dan jangan pakai alat AI.',
      '"Nggak bisa dinilai" hanya untuk hal yang memang butuh interaksi, bukan untuk ragu-ragu. Kalau ragu, pilih jawaban yang paling mendekati.',
    ],
  },
  {
    title: 'Contoh catatan',
    paragraphs: [
      '✗ "Kurang bagus" — terlalu umum, nggak bisa diperiksa.',
      '✓ Elemen: "Menu kategori di header". Masalah: "Kategori yang lagi dibuka nggak ditandai, jadi pengguna bingung lagi di mana."',
    ],
  },
];
