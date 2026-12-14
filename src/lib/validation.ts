import { HEURISTICS } from '../config/heuristics';
import { ANNOTATION_RULES } from '../config/options';
import type { Finding, StatusMap } from './types';

export interface FindingIssue {
  findingId: string;
  messages: string[];
}

/** Masalah pada satu temuan (kosong = lengkap). */
export function validateFinding(f: Finding): string[] {
  const msgs: string[] = [];
  if (ANNOTATION_RULES.requireBbox && !f.bbox) msgs.push('area belum ditandai');
  if (!f.element.trim()) msgs.push('elemen belum diisi');
  if (f.problem.trim().length < ANNOTATION_RULES.minProblemLength)
    msgs.push(`masalah minimal ${ANNOTATION_RULES.minProblemLength} karakter`);
  if (f.severity == null) msgs.push('severity belum dipilih');
  return msgs;
}

/** Daftar pesan yang mencegah screen dikirim. Kosong = siap dikirim. */
export function validateScreen(statuses: StatusMap, findings: Finding[]): string[] {
  const issues: string[] = [];
  for (const h of HEURISTICS) {
    const status = statuses[h.id];
    if (!status) {
      issues.push(`${h.code} belum dinilai`);
      continue;
    }
    if (status === 'ada_masalah') {
      const mine = findings.filter((f) => f.heuristic === h.id);
      if (mine.length === 0) issues.push(`${h.code}: tambahkan minimal satu temuan`);
      mine.forEach((f, i) => {
        const msgs = validateFinding(f);
        if (msgs.length) issues.push(`${h.code} temuan ${i + 1}: ${msgs.join(', ')}`);
      });
    }
  }
  return issues;
}
