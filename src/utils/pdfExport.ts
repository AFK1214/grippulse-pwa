import { translateExercise } from '../i18n/translations';
import type { Language, SetSummary } from '../types/telemetry';

export type PdfTimeRange = 'single_set' | '1d' | '7d' | '30d';
export type PdfExerciseScope = 'all' | 'single' | 'multi';

export interface PdfReportConfig {
  timeRange: PdfTimeRange;
  anchorDate: string;
  selectedSetId: string;
  exerciseScope: PdfExerciseScope;
  selectedExercises: string[];
}

export interface PdfExerciseAggregate {
  exerciseName: string;
  mode: 'A' | 'B' | 'MIXED';
  setCount: number;
  totalReps: number;
  totalTutSec: number;
  avgScorePct: number;
  avgAsiPct: number;
  avgLeftN: number;
  avgRightN: number;
  peakLeftN: number;
  peakRightN: number;
  brakeCueCount: number;
  peakPrelIndex: number;
}

function sanitizeSegment(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, '')
    .replace(/[\\/:*?"<>|]+/g, '');
}

export function toLocalDateKey(input: string | Date): string {
  const dt = input instanceof Date ? input : new Date(input);
  const safe = Number.isNaN(dt.getTime()) ? new Date() : dt;
  const yyyy = safe.getFullYear();
  const mm = String(safe.getMonth() + 1).padStart(2, '0');
  const dd = String(safe.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  const base = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + deltaDays)
    : new Date(Date.now() + deltaDays * 86_400_000);
  return toLocalDateKey(base);
}

export function getDefaultAnchorDate(history: SetSummary[]): string {
  if (history.length > 0) {
    return toLocalDateKey(history[0].dateIso);
  }
  return toLocalDateKey(new Date());
}

export function getDateWindowBounds(
  timeRange: Exclude<PdfTimeRange, 'single_set'>,
  anchorDate: string
): { startDate: string; endDate: string; days: number } {
  const safeEnd = /^\d{4}-\d{2}-\d{2}$/.test(anchorDate)
    ? anchorDate
    : toLocalDateKey(new Date());
  const days = timeRange === '1d' ? 1 : timeRange === '7d' ? 7 : 30;
  const startDate = shiftDateKey(safeEnd, -(days - 1));
  return { startDate, endDate: safeEnd, days };
}

export function getAvailableExercises(history: SetSummary[]): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const s of history) {
    if (!seen.has(s.exerciseName)) {
      seen.add(s.exerciseName);
      ordered.push(s.exerciseName);
    }
  }
  return ordered;
}

export function getSetsInDateWindow(
  history: SetSummary[],
  timeRange: Exclude<PdfTimeRange, 'single_set'>,
  anchorDate: string
): SetSummary[] {
  const { startDate, endDate } = getDateWindowBounds(timeRange, anchorDate);
  return history.filter((s) => {
    const key = toLocalDateKey(s.dateIso);
    return key >= startDate && key <= endDate;
  });
}

export function filterSetsForPdfReport(
  history: SetSummary[],
  config: PdfReportConfig,
  fallbackSet: SetSummary
): SetSummary[] {
  if (config.timeRange === 'single_set') {
    const found = history.find((s) => s.id === config.selectedSetId);
    return [found ?? fallbackSet];
  }

  const windowSets = getSetsInDateWindow(history, config.timeRange, config.anchorDate);
  if (config.exerciseScope === 'all') {
    return windowSets;
  }

  if (config.exerciseScope === 'single') {
    const target = config.selectedExercises[0];
    if (!target) return [];
    return windowSets.filter((s) => s.exerciseName === target);
  }

  if (config.selectedExercises.length === 0) {
    return [];
  }
  const picked = new Set(config.selectedExercises);
  return windowSets.filter((s) => picked.has(s.exerciseName));
}

export function getSetAverageForces(set: SetSummary): { avgLeftN: number; avgRightN: number } {
  if (set.reps.length > 0) {
    const sumL = set.reps.reduce((acc, r) => acc + r.avgLeftN, 0);
    const sumR = set.reps.reduce((acc, r) => acc + r.avgRightN, 0);
    return {
      avgLeftN: Math.round((sumL / set.reps.length) * 10) / 10,
      avgRightN: Math.round((sumR / set.reps.length) * 10) / 10,
    };
  }
  return {
    avgLeftN: Math.round(set.peakLeftN * 0.88 * 10) / 10,
    avgRightN: Math.round(set.peakRightN * 0.88 * 10) / 10,
  };
}

export function buildExerciseBreakdown(sets: SetSummary[]): PdfExerciseAggregate[] {
  const buckets = new Map<string, SetSummary[]>();
  for (const s of sets) {
    const existing = buckets.get(s.exerciseName);
    if (existing) {
      existing.push(s);
    } else {
      buckets.set(s.exerciseName, [s]);
    }
  }

  const result: PdfExerciseAggregate[] = [];
  for (const [exerciseName, group] of buckets.entries()) {
    const count = group.length;
    const hasA = group.some((s) => s.mode === 'A');
    const hasB = group.some((s) => s.mode === 'B');
    const mode: 'A' | 'B' | 'MIXED' = hasA && hasB ? 'MIXED' : hasA ? 'A' : 'B';

    let sumScore = 0;
    let sumAsi = 0;
    let sumLeft = 0;
    let sumRight = 0;
    let totalReps = 0;
    let totalTutSec = 0;
    let peakLeftN = 0;
    let peakRightN = 0;
    let brakeCueCount = 0;
    let peakPrelIndex = 0;

    for (const s of group) {
      const forces = getSetAverageForces(s);
      sumScore += s.executionScorePct;
      sumAsi += s.avgAsiPct;
      sumLeft += forces.avgLeftN;
      sumRight += forces.avgRightN;
      totalReps += s.repsCompleted;
      totalTutSec += s.tutSec;
      peakLeftN = Math.max(peakLeftN, s.peakLeftN);
      peakRightN = Math.max(peakRightN, s.peakRightN);
      if (s.mode === 'A') {
        brakeCueCount += s.brakeCueCount;
        peakPrelIndex = Math.max(peakPrelIndex, s.peakPrelIndex);
      }
    }

    result.push({
      exerciseName,
      mode,
      setCount: count,
      totalReps,
      totalTutSec: Math.round(totalTutSec * 10) / 10,
      avgScorePct: Math.round(sumScore / count),
      avgAsiPct: Math.round((sumAsi / count) * 10) / 10,
      avgLeftN: Math.round((sumLeft / count) * 10) / 10,
      avgRightN: Math.round((sumRight / count) * 10) / 10,
      peakLeftN: Math.round(peakLeftN * 10) / 10,
      peakRightN: Math.round(peakRightN * 10) / 10,
      brakeCueCount,
      peakPrelIndex,
    });
  }

  return result;
}

/**
 * Generates a standardized diagnostic filename for single-set PDF exports:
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
 * Generates a standardized filename for either single-set or period (1D/1W/1M) +
 * single/multi-exercise PDF reports.
 */
export function buildPdfReportFilename(
  config: PdfReportConfig,
  filteredSets: SetSummary[],
  fallbackSet: SetSummary,
  lang: Language
): string {
  if (config.timeRange === 'single_set') {
    return buildPdfFilename(filteredSets[0] ?? fallbackSet, lang);
  }

  const dateSeg = /^\d{4}-\d{2}-\d{2}$/.test(config.anchorDate)
    ? config.anchorDate.replace(/-/g, '')
    : toLocalDateKey(new Date()).replace(/-/g, '');

  const rangeSeg =
    lang === 'zh-Hant'
      ? config.timeRange === '1d'
        ? '一日'
        : config.timeRange === '7d'
        ? '一週'
        : '一個月'
      : config.timeRange === '1d'
      ? '1Day'
      : config.timeRange === '7d'
      ? '1Week'
      : '1Month';

  let exSeg: string;
  if (config.exerciseScope === 'all') {
    exSeg = lang === 'zh-Hant' ? '全部動作' : 'AllExercises';
  } else if (config.exerciseScope === 'single' || config.selectedExercises.length === 1) {
    const pickedName = config.selectedExercises[0];
    exSeg = pickedName
      ? sanitizeSegment(translateExercise(pickedName, lang)) || 'Workout'
      : lang === 'zh-Hant'
      ? '未選動作'
      : 'None';
  } else if (config.selectedExercises.length === 0) {
    exSeg = lang === 'zh-Hant' ? '未選動作' : 'None';
  } else {
    const count = config.selectedExercises.length;
    exSeg = lang === 'zh-Hant' ? `${count}項動作` : `${count}Exercises`;
  }

  return `GripPulse_${dateSeg}_${rangeSeg}_${exSeg}`;
}

/**
 * Temporarily sets document.title to the standardized filename so browser
 * Save-as-PDF dialogs (Chrome, Edge, iOS Safari/Bluefy) pre-populate the
 * PDF filename automatically, then restores the original title after print.
 */
export function exportPdfWithFilename(filename: string): string {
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

export function exportSetToPdf(set: SetSummary, lang: Language): string {
  return exportPdfWithFilename(buildPdfFilename(set, lang));
}
