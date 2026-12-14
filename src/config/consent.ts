import { APP_CONFIG } from './app';

/**
 * Teks persetujuan. Kalau isinya berubah, naikkan CONSENT_VERSION
 * supaya tercatat versi mana yang disetujui tiap anotator.
 */
export const CONSENT_VERSION = 'v1.0';

export const CONSENT_TITLE = 'Persetujuan ikut serta';

export const CONSENT_PARAGRAPHS: string[] = [
  `Kegiatan ini adalah bagian dari penelitian skripsi ${APP_CONFIG.researcherName} (${APP_CONFIG.institution}) tentang evaluasi heuristik antarmuka web.`,
  'Kamu akan menilai beberapa screenshot halaman web menggunakan 10 heuristik Nielsen. Penilaian dikerjakan sendiri, tanpa berdiskusi dengan anotator lain dan tanpa bantuan alat AI (ChatGPT, Gemini, dan sejenisnya).',
  'Data yang dicatat: email, jawaban dan catatanmu, area yang kamu tandai, serta lama waktu pengerjaan.',
  'Jawaban dan catatanmu akan dipakai untuk penelitian dan dapat dirilis sebagai dataset terbuka. Email dan identitasmu tidak akan dipublikasikan.',
  `Keikutsertaan bersifat sukarela. Kalau ada pertanyaan, hubungi ${APP_CONFIG.contactEmail}.`,
];

export const CONSENT_CHECKBOX_LABEL = 'Saya sudah membaca dan setuju ikut serta.';
