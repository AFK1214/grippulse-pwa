import type { Language, RepMetric, SetSummary } from '../types/telemetry';

export interface GripPulseBackupPayload {
  app: 'GripPulse';
  schemaVersion: 1;
  exportedAt: string;
  language: Language;
  setCount: number;
  workoutHistory: SetSummary[];
}

export interface BackupImportParseResult {
  ok: boolean;
  sets: SetSummary[];
  errorCode?: 'FILE_TOO_LARGE' | 'INVALID_JSON' | 'INVALID_SCHEMA' | 'NO_VALID_SETS';
}

const MAX_IMPORT_CHARS = 5_000_000;

export function buildBackupFilename(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `GripPulse_Backup_${yyyy}${mm}${dd}_${hh}${min}.json`;
}

export function serializeBackupPayload(
  workoutHistory: SetSummary[],
  language: Language
): { json: string; filename: string; byteLength: number } {
  const payload: GripPulseBackupPayload = {
    app: 'GripPulse',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    language,
    setCount: workoutHistory.length,
    workoutHistory,
  };
  const json = JSON.stringify(payload, null, 2);
  const byteLength = new Blob([json], { type: 'application/json;charset=utf-8' }).size;
  return {
    json,
    filename: buildBackupFilename(),
    byteLength,
  };
}

export function canShareBackupFiles(): boolean {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.share !== 'function' ||
    typeof navigator.canShare !== 'function'
  ) {
    return false;
  }
  try {
    const probe = new File(['{}'], 'probe.json', { type: 'application/json' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

export function downloadBackupJson(
  workoutHistory: SetSummary[],
  language: Language
): { filename: string; byteLength: number } {
  const { json, filename, byteLength } = serializeBackupPayload(workoutHistory, language);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return { filename, byteLength };
}

export async function shareBackupToCloudDrive(
  workoutHistory: SetSummary[],
  language: Language
): Promise<{
  method: 'shared' | 'downloaded' | 'cancelled';
  filename: string;
  byteLength: number;
}> {
  const { json, filename, byteLength } = serializeBackupPayload(workoutHistory, language);

  if (canShareBackupFiles()) {
    try {
      const file = new File([json], filename, { type: 'application/json' });
      await navigator.share({
        files: [file],
        title: filename,
        text:
          language === 'zh-Hant'
            ? 'GripPulse 訓練紀錄 JSON 備份'
            : 'GripPulse Workout History JSON Backup',
      });
      return { method: 'shared', filename, byteLength };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { method: 'cancelled', filename, byteLength };
      }
      // Fall back to direct download when Web Share fails or is blocked by desktop policy
    }
  }

  downloadBackupJson(workoutHistory, language);
  return { method: 'downloaded', filename, byteLength };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function sanitizeRepMetric(raw: unknown, index: number): RepMetric | null {
  if (!isRecord(raw)) return null;
  if (!isFiniteNumber(raw.avgLeftN) || !isFiniteNumber(raw.avgRightN)) {
    return null;
  }

  return {
    repNumber: Math.max(1, Math.round(finiteNumber(raw.repNumber, index + 1))),
    avgLeftN: finiteNumber(raw.avgLeftN, 0),
    avgRightN: finiteNumber(raw.avgRightN, 0),
    peakLeftN: finiteNumber(raw.peakLeftN, finiteNumber(raw.avgLeftN, 0)),
    peakRightN: finiteNumber(raw.peakRightN, finiteNumber(raw.avgRightN, 0)),
    avgAsiPct: finiteNumber(raw.avgAsiPct, 0),
    peakAsiPct: finiteNumber(raw.peakAsiPct, Math.abs(finiteNumber(raw.avgAsiPct, 0))),
    exceededAsi:
      typeof raw.exceededAsi === 'boolean'
        ? raw.exceededAsi
        : Math.abs(finiteNumber(raw.avgAsiPct, 0)) > 15,
    eccentricDurationSec: finiteNumber(raw.eccentricDurationSec, 0),
    minVelStackMs: finiteNumber(raw.minVelStackMs, 0),
    brakeCueTriggered: Boolean(raw.brakeCueTriggered),
    peakPrelIndex: finiteNumber(raw.peakPrelIndex, 0),
    tutSec: Math.max(0, finiteNumber(raw.tutSec, 0)),
  };
}

function sanitizeSetSummary(raw: unknown): SetSummary | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || raw.id.trim() === '') return null;
  if (typeof raw.exerciseName !== 'string' || raw.exerciseName.trim() === '') return null;
  if (raw.mode !== 'A' && raw.mode !== 'B') return null;

  if (
    !isFiniteNumber(raw.setNumber) ||
    !isFiniteNumber(raw.repsCompleted) ||
    !isFiniteNumber(raw.executionScorePct) ||
    !isFiniteNumber(raw.tutSec) ||
    !isFiniteNumber(raw.avgAsiPct)
  ) {
    return null;
  }

  const rawDateIso = typeof raw.dateIso === 'string' && raw.dateIso ? raw.dateIso : new Date().toISOString();
  const parsedDate = new Date(rawDateIso);
  const safeDateIso = Number.isNaN(parsedDate.getTime()) ? new Date().toISOString() : rawDateIso;
  const displayDate =
    typeof raw.displayDate === 'string' && raw.displayDate
      ? raw.displayDate
      : new Date(safeDateIso).toLocaleDateString('en-US', { month: 'short', day: '2-digit' });

  const rawReps = Array.isArray(raw.reps) ? raw.reps : [];
  const reps: RepMetric[] = [];
  for (let i = 0; i < rawReps.length; i++) {
    const cleanRep = sanitizeRepMetric(rawReps[i], i);
    if (cleanRep) reps.push(cleanRep);
  }

  const brakeCueReps = Array.isArray(raw.brakeCueReps)
    ? raw.brakeCueReps.filter((n): n is number => isFiniteNumber(n))
    : [];
  const asiAlertReps = Array.isArray(raw.asiAlertReps)
    ? raw.asiAlertReps.filter((n): n is number => isFiniteNumber(n))
    : [];

  return {
    id: raw.id.trim(),
    setNumber: Math.max(1, Math.round(raw.setNumber)),
    setId: Math.max(0, Math.round(finiteNumber(raw.setId, raw.setNumber % 16))),
    dateIso: safeDateIso,
    displayDate,
    exerciseName: raw.exerciseName.trim(),
    mode: raw.mode,
    pulleyK: raw.pulleyK === 2 ? 2 : 1,
    tLeadSec: Math.min(0.5, Math.max(0.3, finiteNumber(raw.tLeadSec, 0.4))),
    repTarget: Math.max(0, Math.round(finiteNumber(raw.repTarget, raw.repsCompleted))),
    repsCompleted: Math.max(0, Math.round(raw.repsCompleted)),
    executionScorePct: Math.min(100, Math.max(0, Math.round(raw.executionScorePct))),
    tutSec: Math.max(0, Math.round(raw.tutSec * 10) / 10),
    avgAsiPct: Math.max(0, Math.round(raw.avgAsiPct * 10) / 10),
    peakPrelIndex: Math.max(0, Math.round(finiteNumber(raw.peakPrelIndex, 0))),
    brakeCueCount: Math.max(0, Math.round(finiteNumber(raw.brakeCueCount, brakeCueReps.length))),
    brakeCueReps,
    asiAlertReps,
    peakLeftN: Math.max(0, finiteNumber(raw.peakLeftN, 0)),
    peakRightN: Math.max(0, finiteNumber(raw.peakRightN, 0)),
    syncSource: raw.syncSource === 'FLASH_SYNC' ? 'FLASH_SYNC' : 'LIVE',
    ackedVia0xA4: Boolean(raw.ackedVia0xA4),
    reps,
  };
}

export function parseAndValidateBackupJson(rawText: string): BackupImportParseResult {
  if (rawText.length > MAX_IMPORT_CHARS) {
    return { ok: false, sets: [], errorCode: 'FILE_TOO_LARGE' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, sets: [], errorCode: 'INVALID_JSON' };
  }

  let candidateArray: unknown[] | null = null;
  if (Array.isArray(parsed)) {
    candidateArray = parsed;
  } else if (
    isRecord(parsed) &&
    parsed.app === 'GripPulse' &&
    Array.isArray(parsed.workoutHistory)
  ) {
    candidateArray = parsed.workoutHistory;
  }

  if (!candidateArray) {
    return { ok: false, sets: [], errorCode: 'INVALID_SCHEMA' };
  }

  const validSets: SetSummary[] = [];
  const seenIds = new Set<string>();
  for (const item of candidateArray) {
    const cleanSet = sanitizeSetSummary(item);
    if (cleanSet && !seenIds.has(cleanSet.id)) {
      seenIds.add(cleanSet.id);
      validSets.push(cleanSet);
    }
  }

  if (validSets.length === 0) {
    return { ok: false, sets: [], errorCode: 'NO_VALID_SETS' };
  }

  return { ok: true, sets: validSets };
}
