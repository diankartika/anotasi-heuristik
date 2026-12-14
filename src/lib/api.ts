/**
 * Semua akses ke database ada di file ini.
 * Komponen dan halaman tidak memanggil Supabase langsung, supaya gampang diganti/diuji.
 */
import { INSTRUMENT_VERSION } from '../config/heuristics';
import { supabase } from './supabase';
import type {
  Annotator,
  Assignment,
  AssignmentWithScreen,
  Finding,
  Screen,
  Status,
  StatusMap,
} from './types';

// Kolom screens yang boleh dibaca anotator (lihat column grant di schema.sql).
// JANGAN pakai select('*') pada tabel screens.
const SCREEN_COLUMNS = 'id, image_url, title, page_description, capture_settings, user_goal, target_users, batch';

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

// ---------- Auth & profil ----------

export async function sendLoginLink(email: string): Promise<void> {
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: {
      shouldCreateUser: false, // hanya email yang sudah dibuat di Supabase Auth
      emailRedirectTo: window.location.origin,
    },
  });
  if (error) throw new Error(error.message);
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}

export async function fetchAnnotator(): Promise<Annotator | null> {
  return check(await supabase.from('annotators').select('email, display_name').maybeSingle());
}

export async function fetchConsentVersion(): Promise<string | null> {
  const row = check<{ consent_version: string } | null>(
    await supabase.from('consents').select('consent_version').maybeSingle(),
  );
  return row?.consent_version ?? null;
}

export async function giveConsent(email: string, version: string): Promise<void> {
  check(await supabase.from('consents').insert({ annotator_email: email, consent_version: version }));
}

// ---------- Tugas & screen ----------

export async function fetchAssignments(): Promise<AssignmentWithScreen[]> {
  const rows = check(
    await supabase
      .from('assignments')
      .select('screen_id, order_idx, started_at, submitted_at, active_ms, screen:screens(id, title, batch)')
      .order('order_idx', { ascending: true }),
  );
  return (rows ?? []) as unknown as AssignmentWithScreen[];
}

export async function fetchAssignment(screenId: string): Promise<Assignment | null> {
  return check(
    await supabase
      .from('assignments')
      .select('screen_id, order_idx, started_at, submitted_at, active_ms')
      .eq('screen_id', screenId)
      .maybeSingle(),
  );
}

export async function fetchScreen(screenId: string): Promise<Screen | null> {
  return check(await supabase.from('screens').select(SCREEN_COLUMNS).eq('id', screenId).maybeSingle());
}

// ---------- Jawaban ----------

export async function fetchStatuses(screenId: string): Promise<StatusMap> {
  const rows = check<{ heuristic: number; status: string }[] | null>(
    await supabase.from('heuristic_responses').select('heuristic, status').eq('screen_id', screenId),
  );
  const map: StatusMap = {};
  for (const r of rows ?? []) map[r.heuristic as number] = r.status as Status;
  return map;
}

export async function saveStatus(email: string, screenId: string, heuristic: number, status: Status) {
  check(
    await supabase.from('heuristic_responses').upsert(
      {
        annotator_email: email,
        screen_id: screenId,
        heuristic,
        status,
        instrument_version: INSTRUMENT_VERSION,
      },
      { onConflict: 'annotator_email,screen_id,heuristic' },
    ),
  );
}

export async function fetchFindings(screenId: string): Promise<Finding[]> {
  const rows = check(
    await supabase
      .from('findings')
      .select('id, heuristic, bbox, element, problem, severity')
      .eq('screen_id', screenId)
      .order('created_at', { ascending: true }),
  );
  return (rows ?? []) as Finding[];
}

export async function saveFinding(email: string, screenId: string, f: Finding): Promise<void> {
  check(
    await supabase.from('findings').upsert(
      {
        id: f.id,
        annotator_email: email,
        screen_id: screenId,
        heuristic: f.heuristic,
        bbox: f.bbox,
        element: f.element,
        problem: f.problem,
        severity: f.severity,
        instrument_version: INSTRUMENT_VERSION,
      },
      { onConflict: 'id' },
    ),
  );
}

export async function deleteFinding(id: string): Promise<void> {
  check(await supabase.from('findings').delete().eq('id', id));
}

// ---------- Waktu & pengiriman ----------

export async function startScreen(screenId: string): Promise<void> {
  check(await supabase.rpc('start_screen', { p_screen_id: screenId }));
}

export async function addActiveTime(screenId: string, ms: number): Promise<void> {
  if (ms <= 0) return;
  check(await supabase.rpc('add_active_time', { p_screen_id: screenId, p_ms: Math.round(ms) }));
}

export async function submitScreen(screenId: string, ms: number): Promise<void> {
  check(await supabase.rpc('submit_screen', { p_screen_id: screenId, p_ms: Math.round(ms) }));
}
