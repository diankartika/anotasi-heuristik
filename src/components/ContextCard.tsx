import type { Screen } from '../lib/types';

/** Kartu konteks netral: fakta tentang halaman, tanpa penilaian. */
export function ContextCard({ screen }: { screen: Screen }) {
  const rows: [string, string | null][] = [
    ['Halaman', screen.page_description],
    ['Tujuan utama pengguna', screen.user_goal],
    ['Pengguna sasaran', screen.target_users],
    ['Pengaturan saat diambil', screen.capture_settings],
  ];

  return (
    <section className="context-card">
      <h2 className="context-card__title">{screen.title}</h2>
      <dl>
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="context-card__row">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
      </dl>
    </section>
  );
}
