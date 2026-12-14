import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { APP_CONFIG } from '../config/app';

/** Kerangka halaman: header + konten. */
export function Layout() {
  const { annotator, session, signOut } = useAuth();

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="topbar__title">
          {APP_CONFIG.title}
        </Link>
        {session && (
          <nav className="topbar__nav">
            <Link to="/">Daftar screen</Link>
            <Link to="/panduan">Panduan</Link>
            <span className="topbar__user" title={session.user.email ?? ''}>
              {annotator?.display_name || session.user.email}
            </span>
            <button type="button" className="link-button" onClick={() => void signOut()}>
              Keluar
            </button>
          </nav>
        )}
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
