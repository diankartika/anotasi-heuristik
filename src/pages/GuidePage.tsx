import { Link } from 'react-router-dom';
import { HEURISTICS } from '../config/heuristics';
import { GUIDE_INTRO, GUIDE_SECTIONS } from '../config/instructions';
import { SEVERITY_LEVELS, STATUS_OPTIONS } from '../config/options';

export function GuidePage() {
  return (
    <div className="guide">
      <h1>Panduan</h1>
      <p className="lead">{GUIDE_INTRO}</p>

      {GUIDE_SECTIONS.map((s) => (
        <section key={s.title} className="card">
          <h2>{s.title}</h2>
          {s.paragraphs?.map((p) => (
            <p key={p}>{p}</p>
          ))}
          {s.bullets && (
            <ul>
              {s.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <section className="card">
        <h2>Pilihan status</h2>
        <ul>
          {STATUS_OPTIONS.map((o) => (
            <li key={o.value}>
              <strong>{o.label}</strong>: {o.hint}
            </li>
          ))}
        </ul>
        <h3>Severity</h3>
        <ul>
          {SEVERITY_LEVELS.map((s) => (
            <li key={s.value}>
              <strong>{s.label}</strong>: {s.hint}
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Penjelasan H1–H10</h2>
        {HEURISTICS.map((h) => (
          <details key={h.id} className="guide__heuristic">
            <summary>
              <strong>{h.code}</strong> · {h.name}
            </summary>
            <p>
              <strong>{h.question}</strong>
            </p>
            <p>Coba cek:</p>
            <ul>
              {h.checks.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <p>{h.explanation}</p>
            <p>
              <strong>Pilih "Nggak bisa dinilai":</strong> {h.notAssessableHint}
            </p>
            {h.notes?.map((n) => (
              <p key={n} className="hcard__note">
                {n}
              </p>
            ))}
            <p>
              <strong>Contoh temuan yang baik:</strong> <em>{h.goodExample}</em>
            </p>
          </details>
        ))}
      </section>

      <Link to="/" className="button button--primary">
        Mulai anotasi
      </Link>
    </div>
  );
}
