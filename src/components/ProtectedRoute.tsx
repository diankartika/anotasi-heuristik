import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { APP_CONFIG } from '../config/app';
import { Loading } from './Loading';

interface Props {
  children: ReactNode;
  /** false untuk halaman persetujuan itu sendiri. */
  requireConsent?: boolean;
}

/** Hanya untuk anotator yang login, terdaftar, dan (opsional) sudah setuju. */
export function ProtectedRoute({ children, requireConsent = true }: Props) {
  const { loading, session, annotator, hasConsent, signOut } = useAuth();
  const location = useLocation();

  if (loading) return <Loading />;
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  if (!annotator) {
    return (
      <div className="card narrow">
        <h1>Email belum terdaftar</h1>
        <p>
          Kamu login sebagai <strong>{session.user.email}</strong>, tapi email ini belum terdaftar sebagai anotator.
          Hubungi {APP_CONFIG.contactEmail} kalau menurutmu ini keliru.
        </p>
        <button type="button" className="button" onClick={() => void signOut()}>
          Keluar
        </button>
      </div>
    );
  }

  if (requireConsent && !hasConsent) return <Navigate to="/persetujuan" replace />;

  return <>{children}</>;
}
