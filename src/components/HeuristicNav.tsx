import { HEURISTICS } from '../config/heuristics';
import type { StatusMap } from '../lib/types';

/** Deretan chip H1–H10 yang menunjukkan status; klik untuk lompat ke kartunya. */
export function HeuristicNav({ statuses }: { statuses: StatusMap }) {
  return (
    <nav className="hnav" aria-label="Lompat ke heuristik">
      {HEURISTICS.map((h) => {
        const s = statuses[h.id];
        return (
          <a key={h.id} href={`#h-${h.id}`} className={`hnav__chip${s ? ` hnav__chip--${s}` : ''}`} title={h.name}>
            {h.code}
          </a>
        );
      })}
    </nav>
  );
}
