import type { HeuristicConfig } from '../config/heuristics';
import type { Finding, Status } from '../lib/types';
import { FindingEditor } from './FindingEditor';
import { StatusOptions } from './StatusOptions';

interface Props {
  heuristic: HeuristicConfig;
  status: Status | undefined;
  findings: Finding[];
  readOnly: boolean;
  drawingFor: string | null;
  highlightedFinding: string | null;
  showErrors: boolean;
  onStatusChange: (status: Status) => void;
  onAddFinding: () => void;
  onUpdateFinding: (id: string, patch: Partial<Omit<Finding, 'id' | 'heuristic'>>) => void;
  onDeleteFinding: (id: string) => void;
  onStartDraw: (id: string) => void;
  onFocusFinding: (id: string) => void;
}

/** Satu blok heuristik: pertanyaan, "coba cek", penjelasan, status, dan temuan. */
export function HeuristicCard({
  heuristic: h,
  status,
  findings,
  readOnly,
  drawingFor,
  highlightedFinding,
  showErrors,
  onStatusChange,
  onAddFinding,
  onUpdateFinding,
  onDeleteFinding,
  onStartDraw,
  onFocusFinding,
}: Props) {
  const missing = showErrors && !status;

  return (
    <section className={`hcard${missing ? ' hcard--missing' : ''}`} id={`h-${h.id}`}>
      <header className="hcard__header">
        <span className="hcard__code">{h.code}</span>
        <span className="hcard__name">{h.name}</span>
      </header>

      <p className="hcard__question">{h.question}</p>

      <div className="hcard__checks">
        <span className="hcard__checks-title">Coba cek:</span>
        <ul>
          {h.checks.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </div>

      <details className="hcard__details">
        <summary>Lihat penjelasan</summary>
        <p>{h.explanation}</p>
        <p>
          <strong>Pilih "Nggak bisa dinilai"</strong> {h.notAssessableHint.charAt(0).toLowerCase() + h.notAssessableHint.slice(1)}
        </p>
        {h.notes?.map((n) => (
          <p key={n} className="hcard__note">
            {n}
          </p>
        ))}
        <p>
          <strong>Contoh catatan yang baik:</strong> <em>{h.goodExample}</em>
        </p>
      </details>

      <StatusOptions
        name={`status-${h.id}`}
        value={status}
        disabled={readOnly}
        onChange={(s) => {
          if (s === status) return;
          if (status === 'ada_masalah' && findings.length > 0) {
            const ok = window.confirm(`Temuan untuk ${h.code} akan dihapus. Lanjut?`);
            if (!ok) return;
          }
          onStatusChange(s);
        }}
      />
      {missing && <p className="field__error">Pilih salah satu.</p>}

      {status === 'ada_masalah' && (
        <div className="hcard__findings">
          {findings.map((f, i) => (
            <FindingEditor
              key={f.id}
              finding={f}
              label={`${h.code}.${i + 1}`}
              readOnly={readOnly}
              isDrawing={drawingFor === f.id}
              highlighted={highlightedFinding === f.id}
              showErrors={showErrors}
              onChange={(patch) => onUpdateFinding(f.id, patch)}
              onStartDraw={() => onStartDraw(f.id)}
              onDelete={() => onDeleteFinding(f.id)}
              onFocus={() => onFocusFinding(f.id)}
            />
          ))}
          {!readOnly && (
            <button type="button" className="button button--ghost" onClick={onAddFinding}>
              + Tambah temuan {h.code}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
