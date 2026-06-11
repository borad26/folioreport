// Folioreport — shared constants
//
// Plain values shared between Server Actions ('use server' files, which may
// only export async functions) and Client Components.

/** Max length of the optional per-report notes field (mirrors the textarea). */
export const NOTES_MAX_LENGTH = 1000

/** Default checklist items offered in the report generation modal. */
export const DEFAULT_TASKS = [
  'Monthly maintenance',
  'Security updates',
  'Backup completed',
  'Performance optimization',
  'Content updates',
  'Bug fixes',
] as const

/** Caps applied to persisted completed-task labels (defence-in-depth). */
export const MAX_COMPLETED_TASKS = 50
export const TASK_LABEL_MAX_LENGTH = 200
