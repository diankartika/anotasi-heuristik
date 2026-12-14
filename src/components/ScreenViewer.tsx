import { useRef, useState, type PointerEvent } from 'react';
import type { BBox } from '../lib/types';

export interface ViewerBox {
  id: string;
  bbox: BBox;
  label: string;
  highlighted?: boolean;
}

interface Props {
  imageUrl: string;
  alt: string;
  boxes: ViewerBox[];
  /** true = anotator sedang menandai area; tarik kotak di gambar. */
  drawing: boolean;
  onDrawComplete: (bbox: BBox) => void;
  onBoxClick?: (id: string) => void;
}

const MIN_SIZE = 0.005; // kotak lebih kecil dari ini dianggap klik tak sengaja

const clamp = (v: number) => Math.min(1, Math.max(0, v));

function rectFrom(a: { x: number; y: number }, b: { x: number; y: number }): BBox {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) };
}

const pct = (v: number) => `${(v * 100).toFixed(3)}%`;

/** Menampilkan screenshot, kotak temuan, dan menangani penandaan area. */
export function ScreenViewer({ imageUrl, alt, boxes, drawing, onDrawComplete, onBoxClick }: Props) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const [start, setStart] = useState<{ x: number; y: number } | null>(null);
  const [draft, setDraft] = useState<BBox | null>(null);

  const toPoint = (e: PointerEvent<HTMLDivElement>) => {
    const r = overlayRef.current!.getBoundingClientRect();
    return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) };
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!drawing) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toPoint(e);
    setStart(p);
    setDraft({ x: p.x, y: p.y, w: 0, h: 0 });
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!start) return;
    setDraft(rectFrom(start, toPoint(e)));
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!start) return;
    const box = rectFrom(start, toPoint(e));
    setStart(null);
    setDraft(null);
    if (box.w > MIN_SIZE && box.h > MIN_SIZE) onDrawComplete(box);
  };

  return (
    <div className="viewer">
      <img className="viewer__image" src={imageUrl} alt={alt} draggable={false} />
      <div
        ref={overlayRef}
        className={`viewer__overlay${drawing ? ' viewer__overlay--drawing' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          setStart(null);
          setDraft(null);
        }}
      >
        {boxes.map((b) => (
          <button
            type="button"
            key={b.id}
            className={`viewer__box${b.highlighted ? ' viewer__box--active' : ''}`}
            style={{ left: pct(b.bbox.x), top: pct(b.bbox.y), width: pct(b.bbox.w), height: pct(b.bbox.h) }}
            onClick={() => onBoxClick?.(b.id)}
            tabIndex={drawing ? -1 : 0}
            aria-label={`Temuan ${b.label}`}
          >
            <span className="viewer__label">{b.label}</span>
          </button>
        ))}
        {draft && (
          <div
            className="viewer__box viewer__box--draft"
            style={{ left: pct(draft.x), top: pct(draft.y), width: pct(draft.w), height: pct(draft.h) }}
          />
        )}
      </div>
    </div>
  );
}
