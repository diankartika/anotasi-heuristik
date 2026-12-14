import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from '../lib/api';
import type { Assignment, Finding, SaveState, Screen, Status, StatusMap } from '../lib/types';

const TEXT_SAVE_DELAY_MS = 700;

/**
 * Memuat satu screen beserta jawaban anotator, dan menyimpan setiap perubahan
 * secara otomatis (status langsung, teks temuan dengan jeda singkat).
 */
export function useAnnotation(screenId: string, email: string) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [screen, setScreen] = useState<Screen | null>(null);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [statuses, setStatuses] = useState<StatusMap>({});
  const [findings, setFindings] = useState<Finding[]>([]);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  const findingsRef = useRef<Finding[]>([]);
  const statusesRef = useRef<StatusMap>({});
  const timers = useRef(new Map<string, number>());
  const chains = useRef(new Map<string, Promise<void>>());
  const inflight = useRef(new Set<Promise<void>>());
  const emailRef = useRef(email);
  emailRef.current = email;

  const readOnly = !!assignment?.submitted_at;

  // ---------- Muat data ----------
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    (async () => {
      try {
        const [s, a, st, f] = await Promise.all([
          api.fetchScreen(screenId),
          api.fetchAssignment(screenId),
          api.fetchStatuses(screenId),
          api.fetchFindings(screenId),
        ]);
        if (cancelled) return;
        if (!s || !a) {
          setLoadError('Screen ini tidak ditemukan atau tidak ditugaskan ke kamu.');
          return;
        }
        statusesRef.current = st;
        findingsRef.current = f;
        setScreen(s);
        setAssignment(a);
        setStatuses(st);
        setFindings(f);
        if (!a.submitted_at) await api.startScreen(screenId);
      } catch (err) {
        if (!cancelled) setLoadError((err as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    const pending = timers.current;
    return () => {
      cancelled = true;
      // Saat meninggalkan halaman, simpan teks yang masih menunggu jeda.
      pending.forEach((t, id) => {
        window.clearTimeout(t);
        const f = findingsRef.current.find((x) => x.id === id);
        if (f) void api.saveFinding(emailRef.current, screenId, f).catch(console.error);
      });
      pending.clear();
    };
  }, [screenId]);

  // ---------- Antrean penyimpanan ----------
  // Operasi dengan kunci yang sama (mis. satu temuan) dijalankan berurutan,
  // supaya simpanan lama tidak menimpa yang baru.
  const enqueue = useCallback((key: string, op: () => Promise<void>): Promise<void> => {
    const prev = chains.current.get(key) ?? Promise.resolve();
    const next = prev.catch(() => undefined).then(op);
    chains.current.set(key, next);

    inflight.current.add(next);
    setSaveState('saving');
    next
      .then(() => setSaveError(null))
      .catch((err: Error) => {
        setSaveError(err.message);
        setSaveState('error');
      })
      .finally(() => {
        inflight.current.delete(next);
        if (chains.current.get(key) === next) chains.current.delete(key);
        if (inflight.current.size === 0) {
          setSaveState((s) => (s === 'error' ? 'error' : 'saved'));
        }
      });
    return next;
  }, []);

  const persistFinding = useCallback(
    (id: string) => {
      void enqueue(`finding:${id}`, async () => {
        // Ambil versi terbaru saat benar-benar dijalankan.
        const f = findingsRef.current.find((x) => x.id === id);
        if (!f) return; // sudah dihapus
        await api.saveFinding(email, screenId, f);
      });
    },
    [email, screenId, enqueue],
  );

  const scheduleFindingSave = useCallback(
    (id: string, immediate: boolean) => {
      const existing = timers.current.get(id);
      if (existing) window.clearTimeout(existing);
      if (immediate) {
        timers.current.delete(id);
        persistFinding(id);
        return;
      }
      const t = window.setTimeout(() => {
        timers.current.delete(id);
        persistFinding(id);
      }, TEXT_SAVE_DELAY_MS);
      timers.current.set(id, t);
    },
    [persistFinding],
  );

  // ---------- Aksi ----------
  const addFinding = useCallback(
    (heuristic: number): string => {
      const f: Finding = {
        id: crypto.randomUUID(),
        heuristic,
        bbox: null,
        element: '',
        problem: '',
        severity: null,
      };
      findingsRef.current = [...findingsRef.current, f];
      setFindings(findingsRef.current);
      persistFinding(f.id);
      return f.id;
    },
    [persistFinding],
  );

  const updateFinding = useCallback(
    (id: string, patch: Partial<Omit<Finding, 'id' | 'heuristic'>>) => {
      findingsRef.current = findingsRef.current.map((f) => (f.id === id ? { ...f, ...patch } : f));
      setFindings(findingsRef.current);
      const isText = 'element' in patch || 'problem' in patch;
      scheduleFindingSave(id, !isText);
    },
    [scheduleFindingSave],
  );

  const removeFinding = useCallback(
    (id: string) => {
      const t = timers.current.get(id);
      if (t) window.clearTimeout(t);
      timers.current.delete(id);
      findingsRef.current = findingsRef.current.filter((f) => f.id !== id);
      setFindings(findingsRef.current);
      void enqueue(`finding:${id}`, () => api.deleteFinding(id));
    },
    [enqueue],
  );

  const changeStatus = useCallback(
    (heuristic: number, status: Status) => {
      statusesRef.current = { ...statusesRef.current, [heuristic]: status };
      setStatuses(statusesRef.current);
      void enqueue(`status:${heuristic}`, async () => {
        const latest = statusesRef.current[heuristic];
        if (latest) await api.saveStatus(email, screenId, heuristic, latest);
      });
      if (status !== 'ada_masalah') {
        findingsRef.current
          .filter((f) => f.heuristic === heuristic)
          .forEach((f) => removeFinding(f.id));
      }
    },
    [email, screenId, removeFinding, enqueue],
  );

  /** Simpan semua yang tertunda dan tunggu sampai selesai (dipakai sebelum kirim). */
  const flush = useCallback(async () => {
    const ids = [...timers.current.keys()];
    ids.forEach((id) => {
      window.clearTimeout(timers.current.get(id));
      timers.current.delete(id);
      persistFinding(id);
    });
    await Promise.allSettled([...inflight.current]);
  }, [persistFinding]);

  /** Coba simpan ulang semuanya (setelah gagal, mis. koneksi putus). */
  const retryAll = useCallback(async () => {
    setSaveState('saving');
    setSaveError(null);
    try {
      await Promise.all([
        ...Object.entries(statusesRef.current).map(([h, s]) =>
          api.saveStatus(email, screenId, Number(h), s as Status),
        ),
        ...findingsRef.current.map((f) => api.saveFinding(email, screenId, f)),
      ]);
      setSaveState('saved');
    } catch (err) {
      setSaveError((err as Error).message);
      setSaveState('error');
    }
  }, [email, screenId]);

  return {
    loading,
    loadError,
    screen,
    assignment,
    statuses,
    findings,
    readOnly,
    saveState,
    saveError,
    changeStatus,
    addFinding,
    updateFinding,
    removeFinding,
    flush,
    retryAll,
  };
}
