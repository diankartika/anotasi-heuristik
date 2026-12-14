/**
 * ISI INSTRUMEN — ubah teks di sini tanpa menyentuh kode lain.
 *
 * Setiap kali isi pertanyaan berubah secara berarti, naikkan INSTRUMENT_VERSION.
 * Versi ini ikut tersimpan di setiap jawaban, jadi kamu bisa memisahkan
 * data yang dikumpulkan dengan versi instrumen berbeda.
 */
export const INSTRUMENT_VERSION = 'v1.0';

export interface HeuristicConfig {
  /** Nomor heuristik 1–10 (jangan diubah: dipakai sebagai kunci di database). */
  id: number;
  /** Kode singkat yang tampil di UI, mis. "H1". */
  code: string;
  /** Nama asli heuristik Nielsen. */
  name: string;
  /** Pertanyaan utama. */
  question: string;
  /** Daftar "coba cek" yang memandu anotator. */
  checks: string[];
  /** Penjelasan panjang, disembunyikan di tombol "Lihat penjelasan". */
  explanation: string;
  /** Kapan memilih "Nggak bisa dinilai". */
  notAssessableHint: string;
  /** Catatan tambahan (opsional), mis. hal yang BUKAN masalah. */
  notes?: string[];
  /** Contoh catatan temuan yang baik. Sengaja generik, bukan dari screen yang dinilai. */
  goodExample: string;
}

export const HEURISTICS: HeuristicConfig[] = [
  {
    id: 1,
    code: 'H1',
    name: 'Visibility of system status',
    question: 'Dari layar ini, apakah pengguna bisa tahu dia lagi di mana dan pilihan apa yang lagi aktif?',
    checks: [
      'Menu atau tab yang lagi dibuka ada penandanya? (garis bawah, warna, huruf tebal)',
      'Pilihan yang lagi aktif (bahasa, filter, jenis layanan) tampilannya beda dari yang lain?',
      'Kalau prosesnya beberapa langkah, kelihatan lagi di langkah ke berapa?',
    ],
    explanation:
      'Pengguna sebaiknya nggak perlu menebak-nebak posisinya. Begitu lihat layar, dia harus langsung tahu lagi di bagian mana dan apa yang sedang dipilih.',
    notAssessableHint:
      'Kalau yang mau dinilai baru muncul setelah ada aksi, misalnya animasi loading atau notifikasi "berhasil disimpan".',
    goodExample:
      'Tab kategori di atas form: tab yang aktif warnanya sama dengan yang lain, jadi nggak kelihatan mana yang lagi dipilih.',
  },
  {
    id: 2,
    code: 'H2',
    name: 'Match between system and the real world',
    question: 'Apakah kata-kata, ikon, dan format di layar ini mudah dipahami orang biasa?',
    checks: [
      'Ada istilah teknis, singkatan, atau kode yang bikin orang awam bingung?',
      'Ada ikon yang artinya susah ditebak kalau nggak ada tulisannya?',
      'Format tanggal, harga, atau satuan terasa aneh buat penggunanya?',
      'Urutan informasinya masuk akal, sesuai urutan orang berpikir di dunia nyata?',
    ],
    explanation:
      'Bayangkan orang yang baru pertama kali buka web ini. Kata dan ikonnya harus pakai "bahasa" mereka, bukan bahasa internal perusahaan atau programmer.',
    notAssessableHint: 'Jarang dipakai untuk H2. Pilih ini hanya kalau teks di gambar memang nggak terbaca.',
    notes: [
      'Bahasa atau mata uang yang berasal dari pengaturan di kartu konteks (mis. bahasa Inggris + Rupiah) BUKAN masalah.',
    ],
    goodExample: 'Ikon di samping tombol pencarian: cuma gambar tanpa tulisan, artinya susah ditebak.',
  },
  {
    id: 3,
    code: 'H3',
    name: 'User control and freedom',
    question: 'Kalau pengguna salah langkah di layar ini, gampang nggak buat mundur, batal, atau keluar?',
    checks: [
      'Pop-up atau jendela yang muncul bisa ditutup dengan jelas?',
      'Kalau prosesnya beberapa langkah, ada tombol kembali atau batal?',
      'Pilihan atau isian (keranjang, filter, pilihan tamu) bisa diubah atau dihapus?',
    ],
    explanation:
      'Orang sering salah klik atau berubah pikiran. Layar yang baik selalu kasih "pintu keluar" yang jelas tanpa harus mulai dari awal.',
    notAssessableHint:
      'Kalau jalan keluarnya baru kelihatan setelah dicoba, misalnya apakah ada tombol "undo" setelah menghapus sesuatu.',
    goodExample: 'Pop-up langganan newsletter: nggak ada tombol tutup yang jelas, cuma hilang kalau email diisi.',
  },
  {
    id: 4,
    code: 'H4',
    name: 'Consistency and standards',
    question: 'Apakah tampilan dan istilah di layar ini konsisten, dan sesuai kebiasaan web pada umumnya?',
    checks: [
      'Tombol atau elemen dengan fungsi yang sama tampilannya juga sama?',
      'Satu hal selalu disebut dengan nama yang sama (nggak ganti-ganti)?',
      'Link kelihatan bisa diklik? Ikon umum (search, keranjang, akun) ada di tempat yang biasa?',
    ],
    explanation:
      'Pengguna membawa kebiasaan dari web lain. Kalau sesuatu terlihat atau disebut beda-beda, mereka harus belajar ulang.',
    notAssessableHint: 'Jarang dipakai untuk H4. Hampir semua hal di H4 bisa dinilai dari gambar.',
    goodExample:
      'Dua tombol "Lanjut" di form: satu biru terisi, satu cuma teks biasa, padahal fungsinya sama.',
  },
  {
    id: 5,
    code: 'H5',
    name: 'Error prevention',
    question: 'Apakah desain layar ini membantu pengguna supaya nggak salah sejak awal?',
    checks: [
      'Kolom isian jelas formatnya (tanggal, nomor HP, dan sebagainya)?',
      'Pilihan yang terbatas disediakan sebagai pilihan, bukan diketik bebas?',
      'Tombol berbahaya (hapus, batal pesanan) terpisah dan beda dari tombol biasa?',
    ],
    explanation:
      'Lebih baik mencegah kesalahan daripada memberi pesan error setelahnya. Desain yang baik membuat pilihan yang salah susah dilakukan.',
    notAssessableHint: 'Jarang dipakai untuk H5. Kalau layar ini nggak punya isian atau aksi yang bisa salah dilakukan, pilih Aman.',
    notes: ['Pop-up konfirmasi yang baru muncul setelah diklik nggak usah dinilai.'],
    goodExample: 'Kolom tanggal lahir: ketik bebas tanpa contoh format, gampang salah tulis.',
  },
  {
    id: 6,
    code: 'H6',
    name: 'Recognition rather than recall',
    question: 'Apakah pengguna cukup melihat layar ini tanpa harus menghafal sesuatu?',
    checks: [
      'Label kolom tetap kelihatan (bukan cuma placeholder yang hilang saat mulai ngetik)?',
      'Ikon untuk fungsi yang nggak umum ada tulisannya?',
      'Fitur penting kelihatan, bukan disembunyikan sampai pengguna harus ingat letaknya?',
    ],
    explanation:
      'Mengingat itu berat, melihat itu gampang. Informasi dan pilihan yang dibutuhkan sebaiknya terlihat di layar saat dibutuhkan.',
    notAssessableHint: 'Kalau penilaiannya butuh tahu apa yang terjadi di halaman sebelumnya atau setelah diklik.',
    goodExample: 'Form login: label "Email" cuma berupa placeholder, hilang begitu mulai ngetik.',
  },
  {
    id: 7,
    code: 'H7',
    name: 'Flexibility and efficiency of use',
    question: 'Apakah hal yang sering dilakukan di layar ini bisa dikerjakan dengan cepat?',
    checks: [
      'Daftar yang panjang punya search, filter, atau urutkan?',
      'Form yang panjang punya isian otomatis atau pilihan bawaan?',
      'Ada jalan pintas untuk tugas yang paling sering dilakukan di halaman ini?',
    ],
    explanation:
      'Pengguna baru dan pengguna yang sudah sering datang sama-sama perlu dilayani. Hal yang sering dilakukan sebaiknya nggak butuh banyak langkah.',
    notAssessableHint: 'Kalau kecepatannya baru bisa dinilai setelah mencoba alurnya.',
    notes: ['Halaman simpel yang memang nggak butuh jalan pintas → Aman.'],
    goodExample: 'Daftar 200 produk: nggak ada filter harga atau kategori, harus scroll satu per satu.',
  },
  {
    id: 8,
    code: 'H8',
    name: 'Aesthetic and minimalist design',
    question: 'Apakah isi layar ini fokus, tanpa hal-hal yang nggak perlu?',
    checks: [
      'Ada promo atau hiasan yang menutupi atau mengalihkan perhatian dari isi utama?',
      'Ada teks yang kepanjangan atau diulang-ulang?',
      'Tombol utama susah ditemukan karena terlalu banyak elemen yang berebut perhatian?',
    ],
    explanation:
      'Setiap elemen tambahan bersaing dengan informasi yang penting. Layar yang fokus bikin pengguna cepat menemukan yang dia cari.',
    notAssessableHint: 'Jarang dipakai untuk H8. Pilih ini hanya kalau gambarnya terpotong sampai isi utama nggak kelihatan.',
    notes: ['Nggak suka warnanya, atau gayanya terkesan jadul? Itu selera, bukan masalah.'],
    goodExample: 'Banner promo di tengah halaman: menutupi setengah form pencarian.',
  },
  {
    id: 9,
    code: 'H9',
    name: 'Help users recognize, diagnose, and recover from errors',
    question: 'Kalau ada pesan error di layar ini, apakah pesannya jelas dan membantu memperbaikinya?',
    checks: [
      'Pesannya menjelaskan kenapa error terjadi?',
      'Ada petunjuk cara memperbaikinya?',
      'Kolom atau bagian yang salah ditunjukkan?',
    ],
    explanation:
      'Pesan error yang baik pakai bahasa biasa, menjelaskan masalahnya, dan memberi jalan keluar.',
    notAssessableHint: 'Kalau nggak ada pesan error sama sekali di gambar.',
    goodExample: 'Pesan di atas form: cuma tulisan "Error 422", nggak bilang kolom mana yang salah.',
  },
  {
    id: 10,
    code: 'H10',
    name: 'Help and documentation',
    question: 'Kalau ada bagian yang ribet di layar ini, apakah ada bantuan yang gampang ditemukan?',
    checks: [
      'Form atau pengaturan yang rumit ada keterangan, tooltip, atau contoh?',
      'Halaman yang mungkin bikin bingung ada akses ke FAQ atau kontak?',
    ],
    explanation:
      'Idealnya layar bisa dipakai tanpa bantuan. Tapi kalau ada bagian yang rumit, bantuan harus gampang ditemukan dan langsung ke inti.',
    notAssessableHint: 'Kalau bantuannya mungkin ada tapi baru muncul setelah diklik atau di-hover.',
    notes: ['Halaman simpel tanpa bantuan → Aman.'],
    goodExample: 'Form klaim asuransi: banyak istilah khusus tanpa penjelasan atau link bantuan.',
  },
];
