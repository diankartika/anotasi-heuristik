import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loading } from '../components/Loading';
import { ProgressBar } from '../components/ProgressBar';
import { fetchAssignments } from '../lib/api';
import type { AssignmentWithScreen } from '../lib/types';

function statusLabel(a: AssignmentWithScreen) {
  if (a.submitted_at) return { text: 'Selesai', cls: 'done' };
  if (a.started_at) return { text: 'Sedang dikerjakan', cls: 'progress' };
  return { text: 'Belum mulai', cls: 'todo' };
}

export function DashboardPage() {
  const [items, setItems] = useState<AssignmentWithScreen[] | null>(null);
  const [error, setError] = useState('');
  const [params] = useSearchParams();

  useEffect(() => {
    fetchAssignments()
      .then(setItems)
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) return <p className="field__error">Gagal memuat daftar: {error}</p>;
  if (!items) return <Loading />;

  const done = items.filter((a) => a.submitted_at).length;
  const next = items.find((a) => !a.submitted_at);

  return (
    <div className="dashboard">
      <h1>Daftar screen</h1>
      {params.get('selesai') && next == null && (
        <p className="notice notice--success">Semua screen sudah selesai. Terima kasih banyak! 🎉</p>
      )}
      <ProgressBar done={done} total={items.length} />

      {next && (
        <Link to={`/screen/${encodeURIComponent(next.screen_id)}`} className="button button--primary">
          {next.started_at ? 'Lanjutkan' : 'Mulai'}: screen ke-{items.indexOf(next) + 1}
        </Link>
      )}

      {items.length === 0 ? (
        <p className="muted">Belum ada screen yang ditugaskan ke kamu.</p>
      ) : (
        <ol className="screen-list">
          {items.map((a, i) => {
            const st = statusLabel(a);
            return (
              <li key={a.screen_id} className="screen-list__item">
                <span className="screen-list__no">{i + 1}</span>
                <Link to={`/screen/${encodeURIComponent(a.screen_id)}`} className="screen-list__title">
                  {a.screen?.title ?? a.screen_id}
                </Link>
                <span className={`badge badge--${st.cls}`}>{st.text}</span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
