import type { Status } from '../lib/types';

/** Pilihan status per heuristik. `value` disimpan di database, jangan diubah. */
export const STATUS_OPTIONS: { value: Status; label: string; hint: string }[] = [
  { value: 'ada_masalah', label: 'Ada masalah', hint: 'Tandai area dan tulis temuannya' },
  { value: 'aman', label: 'Aman', hint: 'Sudah dicek, nggak nemu masalah' },
  { value: 'tidak_bisa_dinilai', label: 'Nggak bisa dinilai', hint: 'Butuh klik atau interaksi dulu' },
];

/** Skala severity (mengikuti skala Nielsen 1–4). */
export const SEVERITY_LEVELS: { value: number; label: string; hint: string }[] = [
  { value: 1, label: '1 · Kosmetik', hint: 'Cuma soal tampilan, nggak mengganggu' },
  { value: 2, label: '2 · Minor', hint: 'Sedikit mengganggu, pengguna masih bisa lanjut' },
  { value: 3, label: '3 · Mayor', hint: 'Bikin pengguna kesulitan atau lambat' },
  { value: 4, label: '4 · Kritis', hint: 'Bikin pengguna gagal menyelesaikan tugas' },
];

/** Aturan validasi sebelum screen boleh dikirim. */
export const ANNOTATION_RULES = {
  /** Wajib menandai area di gambar untuk setiap temuan. */
  requireBbox: true,
  /** Minimal panjang teks "Masalah" (karakter), supaya nggak diisi asal. */
  minProblemLength: 10,
  /** Interval simpan waktu aktif ke server (ms). */
  activeTimeFlushMs: 30_000,
};
