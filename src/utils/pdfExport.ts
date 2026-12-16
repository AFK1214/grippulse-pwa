import { translateExercise } from '../i18n/translations';
import type { Language, SetSummary } from '../types/telemetry';

function sanitizeSegment(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, '')
    .replace(/[\\/:*?"<>|]+/g, '');
}

/**
 * Generates a standardized diagnostic filename for PDF exports:
 * e.g. GripPulse_20261216_0233_Set21_ModeA_LatPulldown
 * or   GripPulse_20261216_0233_Set21_ModeA_高位下拉
 */
export function buildPdfFilename(set: SetSummary, lang: Language): string {
  const parsed = new Date(set.dateIso);
  const dt = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const min = String(dt.getMinutes()).padStart(2, '0');

  const setPad = String(set.setNumber).padStart(2, '0');
  const exerciseLabel = sanitizeSegment(translateExercise(set.exerciseName, lang)) || 'Workout';

  return `GripPulse_${yyyy}${mm}${dd}_${hh}${min}_Set${setPad}_Mode${set.mode}_${exerciseLabel}`;
}

/**
 * Temporarily sets document.title to the standardized filename so browser
 * Save-as-PDF dialogs (Chrome, Edge, iOS Safari/Bluefy) pre-populate the
 * PDF filename automatically, then restores the original title after print.
 */
export function exportSetToPdf(set: SetSummary, lang: Language): string {
  const filename = buildPdfFilename(set, lang);
  const originalTitle = document.title;
  document.title = filename;

  let restored = false;
  const restoreTitle = () => {
    if (restored) return;
    restored = true;
    document.title = originalTitle;
    window.removeEventListener('afterprint', restoreTitle);
  };

  window.addEventListener('afterprint', restoreTitle);
  window.setTimeout(restoreTitle, 4000);
  window.print();

  return filename;
}
