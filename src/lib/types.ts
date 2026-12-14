export type Status = 'ada_masalah' | 'aman' | 'tidak_bisa_dinilai';

/** Kotak area, ternormalisasi 0–1 terhadap lebar & tinggi gambar. */
export interface BBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Annotator {
  email: string;
  display_name: string | null;
}

export interface Screen {
  id: string;
  image_url: string;
  title: string;
  page_description: string | null;
  capture_settings: string | null;
  user_goal: string | null;
  target_users: string | null;
  batch: number;
}

export interface Assignment {
  screen_id: string;
  order_idx: number;
  started_at: string | null;
  submitted_at: string | null;
  active_ms: number;
}

export interface AssignmentWithScreen extends Assignment {
  screen: Pick<Screen, 'id' | 'title' | 'batch'> | null;
}

export interface Finding {
  id: string;
  heuristic: number;
  bbox: BBox | null;
  element: string;
  problem: string;
  severity: number | null;
}

/** Status per heuristik untuk satu screen: { 1: 'aman', 8: 'ada_masalah', ... } */
export type StatusMap = Partial<Record<number, Status>>;

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';
