import { validateBackup, type BackupPlan } from './backups.ts';
import { documentFromNotes, documentModel, type PlanDocument } from './documents.ts';

/** What an Import plan box holds: plans from a Party Map JSON file, or one plan from notes text. */
export type PlanImport = { kind: 'json'; plans: BackupPlan[] } | { kind: 'notes'; document: PlanDocument };

/** Imported text is untrusted: JSON must be a valid Party Map backup, notes must contain tracks. */
export function readPlanImport(text: string): PlanImport {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('Choose a plan file or paste notes.');
  if (trimmed.startsWith('{')) {
    if (text.length > 20000000) throw new Error('Keep plan files below 20 MB.');
    let parsed: unknown;
    try { parsed = JSON.parse(trimmed); } catch { throw new Error('This JSON file could not be read. Choose a file saved by Export plan.'); }
    const plans = validateBackup(parsed).plans;
    if (!plans.some(p => documentModel(p.document).tracks.length)) throw new Error('This plan file has no tracks.');
    return { kind: 'json', plans };
  }
  if (text.length > 500000) throw new Error('Keep notes under 500,000 characters.');
  const document = documentFromNotes(text);
  if (!documentModel(document).tracks.length) throw new Error('Add at least one track.');
  return { kind: 'notes', document };
}
