import { validateFinding } from '../lib/validation';
import type { Finding } from '../lib/types';
import { SeverityPicker } from './SeverityPicker';

interface Props {
  finding: Finding;
  label: string;
  readOnly: boolean;
  isDrawing: boolean;
  highlighted: boolean;
  showErrors: boolean;
  onChange: (patch: Partial<Omit<Finding, 'id' | 'heuristic'>>) => void;
  onStartDraw: () => void;
  onDelete: () => void;
  onFocus: () => void;
}

/** Satu temuan: area di gambar, elemen, masalah, severity. */
export function FindingEditor({
  finding,
  label,
  readOnly,
  isDrawing,
  highlighted,
  showErrors,
  onChange,
  onStartDraw,
  onDelete,
  onFocus,
}: Props) {
  const issues = showErrors ? validateFinding(finding) : [];

  return (
    <div
      className={`finding${highlighted ? ' finding--active' : ''}`}
      onFocusCapture={onFocus}
      id={`finding-${finding.id}`}
    >
      <div className="finding__header">
        <strong>Temuan {label}</strong>
        {!readOnly && (
          <button type="button" className="link-button link-button--danger" onClick={onDelete}>
            Hapus
          </button>
        )}
      </div>

      <div className="finding__area">
        {finding.bbox ? <span className="ok">✓ Area sudah ditandai</span> : <span className="muted">Area belum ditandai</span>}
        {!readOnly && (
          <button type="button" className={`button button--small${isDrawing ? ' is-active' : ''}`} onClick={onStartDraw}>
            {isDrawing ? 'Tarik kotak di gambar…' : finding.bbox ? 'Ubah area' : 'Tandai area'}
          </button>
        )}
      </div>

      <label className="field">
        <span className="field__label">Elemen apa yang bermasalah?</span>
        <input
          type="text"
          value={finding.element}
          placeholder="mis. Tombol kirim di bawah form"
          readOnly={readOnly}
          onChange={(e) => onChange({ element: e.target.value })}
        />
      </label>

      <label className="field">
        <span className="field__label">Kenapa itu masalah?</span>
        <textarea
          rows={2}
          value={finding.problem}
          placeholder="Tulis singkat, 1 kalimat"
          readOnly={readOnly}
          onChange={(e) => onChange({ problem: e.target.value })}
        />
      </label>

      <SeverityPicker
        name={`severity-${finding.id}`}
        value={finding.severity}
        disabled={readOnly}
        onChange={(severity) => onChange({ severity })}
      />

      {issues.length > 0 && <p className="field__error">Belum lengkap: {issues.join(', ')}.</p>}
    </div>
  );
}
