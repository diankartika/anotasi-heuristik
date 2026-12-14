import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { CONSENT_VERSION } from '../config/consent';
import { fetchAnnotator, fetchConsentVersion, signOut as apiSignOut } from '../lib/api';
import { supabase } from '../lib/supabase';
import type { Annotator } from '../lib/types';

interface AuthState {
  loading: boolean;
  session: Session | null;
  /** null = login berhasil tapi email belum terdaftar di tabel annotators. */
  annotator: Annotator | null;
  /** true kalau sudah menyetujui versi consent yang berlaku sekarang. */
  hasConsent: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [initializing, setInitializing] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [annotator, setAnnotator] = useState<Annotator | null>(null);
  const [hasConsent, setHasConsent] = useState(false);
  const lastUserId = useRef<string | null>(null);

  const loadProfile = useCallback(async (s: Session | null) => {
    if (!s) {
      setAnnotator(null);
      setHasConsent(false);
      return;
    }
    setProfileLoading(true);
    try {
      const [a, consentVersion] = await Promise.all([fetchAnnotator(), fetchConsentVersion()]);
      setAnnotator(a);
      setHasConsent(consentVersion === CONSENT_VERSION);
    } catch (err) {
      console.error(err);
      setAnnotator(null);
      setHasConsent(false);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      lastUserId.current = data.session?.user.id ?? null;
      setSession(data.session);
      await loadProfile(data.session);
      if (mounted) setInitializing(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      // INITIAL_SESSION sudah ditangani getSession() di atas.
      if (event === 'INITIAL_SESSION') return;
      setSession(s);
      // Muat ulang profil hanya kalau penggunanya berganti (login/logout),
      // bukan saat token diperbarui atau tab kembali aktif.
      const userId = s?.user.id ?? null;
      if (userId === lastUserId.current) return;
      lastUserId.current = userId;
      // Jangan await di dalam callback ini (rekomendasi supabase-js).
      setTimeout(() => {
        void loadProfile(s);
      }, 0);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const refresh = useCallback(() => loadProfile(session), [loadProfile, session]);

  const signOut = useCallback(async () => {
    await apiSignOut();
    lastUserId.current = null;
    setSession(null);
    setAnnotator(null);
    setHasConsent(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{ loading: initializing || profileLoading, session, annotator, hasConsent, refresh, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>');
  return ctx;
}
