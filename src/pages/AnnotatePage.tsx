import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ContextCard } from '../components/ContextCard';
import { HeuristicCard } from '../components/HeuristicCard';
import { HeuristicNav } from '../components/HeuristicNav';
import { Loading } from '../components/Loading';
import { ScreenViewer, type ViewerBox } from '../components/ScreenViewer';
import { HEURISTICS } from '../config/heuristics';
import { ANNOTATION_RULES } from '../config/options';
import { useActiveTime } from '../hooks/useActiveTime';
import { useAnnotation } from '../hooks/useAnnotation';
import { addActiveTime, fetchAssignments, submitScreen } from '../lib/api';
import type { BBox, Status } from '../lib/types';
import { validateScreen } from '../lib/validation';

const SAVE_LABEL = {
  idle: '',
  saving: 'Menyimpan…',
  saved: 'Tersimpan',
  error: 'Gagal menyimpan',
} as const;

export function AnnotatePage() {
  const { screenId = '' } = useParams();
  const { annotator } = useAuth();
  const navigate = useNavigate();
  const a = useAnnotation(screenId, annotator!.email);

  const [drawingFor, setDrawingFor] = useState<string | null>(null);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const timing = !a.loading && !a.loadError && !a.readOnly;
  const { takeDelta } = useActiveTime(timing);

  // Simpan waktu aktif berkala dan saat meninggalkan halaman.
  useEffect(() => {
    if (!timing) return;
    const flushTime = () => {
      const ms = takeDelta();
      if (ms > 0) void addActiveTime(screenId, ms).catch(console.error);
    };
    const timer = window.setInterval(flushTime, ANNOTATION_RULES.activeTimeFlushMs);
    window.addEventListener('pagehide', flushTime);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pagehide', flushTime);
      flushTime();
    };
  }, [timing, screenId, takeDelta]);

  // Esc membatalkan penandaan area.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawingFor(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Reset state lokal saat pindah screen.
  useEffect(() => {
    setDrawingFor(null);
    setHighlighted(null);
    setShowErrors(false);
    setSubmitError('');
  }, [screenId]);

  // Label temuan, mis. "H3.2"
  const labels = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of HEURISTICS) {
      a.findings
        .filter((f) => f.heuristic === h.id)
        .forEach((f, i) => map.set(f.id, `${h.code}.${i + 1}`));
    }
    return map;
  }, [a.findings]);

  const boxes: ViewerBox[] = useMemo(
    () =>
      a.findings
        .filter((f): f is typeof f & { bbox: BBox } => f.bbox !== null)
        .map((f) => ({
          id: f.id,
          bbox: f.bbox,
          label: labels.get(f.id) ?? '',
          highlighted: f.id === highlighted || f.id === drawingFor,
        })),
    [a.findings, labels, highlighted, drawingFor],
  );

  const issues = useMemo(() => validateScreen(a.statuses, a.findings), [a.statuses, a.findings]);

  const scrollToFinding = (id: string) => {
    document.getElementById(`finding-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const onStatusChange = useCallback(
    (heuristic: number, status: Status) => {
      a.changeStatus(heuristic, status);
      if (status !== 'ada_masalah') {
        // temuan H ini dihapus; hentikan penandaan kalau sedang menandai salah satunya
        const ids = new Set(a.findings.filter((f) => f.heuristic === heuristic).map((f) => f.id));
        setDrawingFor((cur) => (cur && ids.has(cur) ? null : cur));
      }
      if (status === 'ada_masalah' && !a.findings.some((f) => f.heuristic === heuristic)) {
        const id = a.addFinding(heuristic);
        setDrawingFor(id);
        setHighlighted(id);
      }
    },
    [a],
  );

  const onSubmit = async () => {
    setSubmitError('');
    if (issues.length > 0) {
      setShowErrors(true);
      document.getElementById('submit-issues')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSubmitting(true);
    try {
      await a.flush();
      await submitScreen(screenId, takeDelta());
      const list = await fetchAssignments();
      const next = list.find((x) => !x.submitted_at && x.screen_id !== screenId);
      navigate(next ? `/screen/${encodeURIComponent(next.screen_id)}` : '/?selesai=1');
    } catch (err) {
      setSubmitError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (a.loading) return <Loading />;
  if (a.loadError || !a.screen) {
    return (
      <div className="card narrow">
        <p className="field__error">{a.loadError ?? 'Screen tidak ditemukan.'}</p>
        <Link to="/">Kembali ke daftar</Link>
      </div>
    );
  }

  return (
    <div className="annotate">
      <section className="annotate__viewer">
        {drawingFor && (
          <div className="drawing-banner">
            Tarik kotak di gambar untuk menandai area temuan <strong>{labels.get(drawingFor)}</strong>.
            <button type="button" className="link-button" onClick={() => setDrawingFor(null)}>
              Batal (Esc)
            </button>
          </div>
        )}
        <ScreenViewer
          imageUrl={a.screen.image_url}
          alt={a.screen.title}
          boxes={boxes}
          drawing={!!drawingFor}
          onDrawComplete={(bbox) => {
            if (!drawingFor) return;
            a.updateFinding(drawingFor, { bbox });
            setHighlighted(drawingFor);
            scrollToFinding(drawingFor);
            setDrawingFor(null);
          }}
          onBoxClick={(id) => {
            setHighlighted(id);
            scrollToFinding(id);
          }}
        />
      </section>

      <section className="annotate__panel">
        <ContextCard screen={a.screen} />

        <div className="annotate__toolbar">
          <HeuristicNav statuses={a.statuses} />
          <span className={`save-state save-state--${a.saveState}`}>
            {SAVE_LABEL[a.saveState]}
            {a.saveState === 'error' && (
              <button type="button" className="link-button" onClick={() => void a.retryAll()}>
                Coba lagi
              </button>
            )}
          </span>
        </div>
        {a.saveError && <p className="field__error">Detail: {a.saveError}</p>}

        {a.readOnly && (
          <p className="notice">Screen ini sudah dikirim. Jawabanmu ditampilkan tapi tidak bisa diubah.</p>
        )}

        {HEURISTICS.map((h) => (
          <HeuristicCard
            key={h.id}
            heuristic={h}
            status={a.statuses[h.id]}
            findings={a.findings.filter((f) => f.heuristic === h.id)}
            readOnly={a.readOnly}
            drawingFor={drawingFor}
            highlightedFinding={highlighted}
            showErrors={showErrors}
            onStatusChange={(s) => onStatusChange(h.id, s)}
            onAddFinding={() => {
              const id = a.addFinding(h.id);
              setDrawingFor(id);
              setHighlighted(id);
            }}
            onUpdateFinding={a.updateFinding}
            onDeleteFinding={(id) => {
              if (drawingFor === id) setDrawingFor(null);
              a.removeFinding(id);
            }}
            onStartDraw={(id) => {
              setDrawingFor((cur) => (cur === id ? null : id));
              setHighlighted(id);
            }}
            onFocusFinding={setHighlighted}
          />
        ))}

        {!a.readOnly && (
          <div className="submit-box" id="submit-issues">
            {showErrors && issues.length > 0 && (
              <div className="notice notice--warn">
                <strong>Belum bisa dikirim:</strong>
                <ul>
                  {issues.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
            {submitError && <p className="field__error">{submitError}</p>}
            <button
              type="button"
              className="button button--primary button--large"
              onClick={() => void onSubmit()}
              disabled={submitting}
            >
              {submitting ? 'Mengirim…' : 'Kirim & lanjut'}
            </button>
            <p className="muted">Setelah dikirim, jawaban untuk screen ini tidak bisa diubah lagi.</p>
          </div>
        )}
      </section>
    </div>
  );
}
