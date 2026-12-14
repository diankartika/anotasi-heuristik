import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { APP_CONFIG } from '../config/app';
import { sendLoginLink } from '../lib/api';

export function LoginPage() {
  const { session, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');

  if (!loading && session) return <Navigate to="/" replace />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setState('sending');
    setError('');
    try {
      await sendLoginLink(email);
      setState('sent');
    } catch (err) {
      const msg = (err as Error).message;
      setError(
        /signups not allowed|not found|user/i.test(msg)
          ? 'Email ini belum terdaftar sebagai anotator. Pakai email yang kamu berikan ke peneliti.'
          : /rate limit|too many/i.test(msg)
            ? 'Terlalu banyak permintaan. Tunggu beberapa menit lalu coba lagi.'
            : `Gagal mengirim link: ${msg}`,
      );
      setState('error');
    }
  };

  return (
    <div className="card narrow">
      <h1>{APP_CONFIG.title}</h1>
      {state === 'sent' ? (
        <>
          <p>
            Link masuk sudah dikirim ke <strong>{email}</strong>. Buka email itu dan klik linknya
            <strong> di browser yang sama</strong>.
          </p>
          <p className="muted">Nggak ada di kotak masuk? Cek folder Spam atau Promosi.</p>
          <button type="button" className="link-button" onClick={() => setState('idle')}>
            Pakai email lain
          </button>
        </>
      ) : (
        <form onSubmit={onSubmit} className="stack">
          <p>Masukkan email yang sudah didaftarkan peneliti. Kami akan mengirim link untuk masuk, tanpa password.</p>
          <label className="field">
            <span className="field__label">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
            />
          </label>
          {error && <p className="field__error">{error}</p>}
          <button type="submit" className="button button--primary" disabled={state === 'sending'}>
            {state === 'sending' ? 'Mengirim…' : 'Kirim link masuk'}
          </button>
        </form>
      )}
    </div>
  );
}
