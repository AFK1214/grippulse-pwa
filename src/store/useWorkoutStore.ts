import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { detectBleSupport, GripPulseBleManager } from '../ble/bleManager';
import { BIOMECHANICS } from '../ble/gattCodec';
import {
  EXERCISE_PRESETS,
  findPresetById,
  findPresetByName,
} from '../data/exercisePresets';
import type {
  BleSupportInfo,
  ConnectionStatus,
  ControlCommandLog,
  HardwareMode,
  Language,
  PacketStats,
  PulleyRatio,
  RepMetric,
  RepPhase,
  SetSummary,
  SimulatorPreset,
  TelemetryFrame,
  ViewMode,
} from '../types/telemetry';

const HISTORY_STORAGE_KEY = 'grippulse_workout_history_v1';
const LANG_STORAGE_KEY = 'grippulse_lang_v1';
const LAST_BACKUP_STORAGE_KEY = 'grippulse_last_backup_v1';
const REST_MIN_SEC = 0;
const REST_MAX_SEC = 600;

function loadLastBackupIso(): string | null {
  try {
    const stored = localStorage.getItem(LAST_BACKUP_STORAGE_KEY);
    if (stored && !Number.isNaN(Date.parse(stored))) return stored;
  } catch {
    // Ignore storage read issues
  }
  return null;
}

function loadInitialLanguage(): Language {
  try {
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === 'en' || stored === 'zh-Hant') return stored;
  } catch {
    // Ignore storage read issues
  }
  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('zh')) {
    return 'zh-Hant';
  }
  return 'en';
}

function buildSeededReps(
  count: number,
  mode: HardwareMode,
  baseLeft: number,
  baseRight: number,
  asiRampEndPct: number,
  brakeRepNum: number | null
): RepMetric[] {
  const reps: RepMetric[] = [];
  for (let i = 1; i <= count; i++) {
    const progress = count > 1 ? (i - 1) / (count - 1) : 0;
    const asi = asiRampEndPct * (0.45 + 0.55 * progress);
    const left = Math.round((baseLeft - asi * 0.45) * 10) / 10;
    const right = Math.round((baseRight + asi * 0.55) * 10) / 10;
    const maxF = Math.max(left, right);
    const realAsi = maxF >= 5 ? Math.round(((right - left) / maxF) * 1000) / 10 : 0;
    const isBrake = mode === 'A' && brakeRepNum === i;
    const eccDur = mode === 'B' ? 0 : isBrake ? 1.1 : 2.7;
    const minVel = mode === 'B' ? 0 : isBrake ? -0.54 : -0.21;
    const peakPrel = mode === 'B' ? 0 : Math.round(right * 0.42 + i * 1.8);

    reps.push({
      repNumber: i,
      avgLeftN: left,
      avgRightN: right,
      peakLeftN: Math.round((left + 14) * 10) / 10,
      peakRightN: Math.round((right + 16) * 10) / 10,
      avgAsiPct: realAsi,
      peakAsiPct: Math.round(Math.abs(realAsi) * 10) / 10,
      exceededAsi: Math.abs(realAsi) > BIOMECHANICS.ASI_THRESHOLD_PCT,
      eccentricDurationSec: eccDur,
      minVelStackMs: minVel,
      brakeCueTriggered: isBrake,
      peakPrelIndex: peakPrel,
      tutSec: mode === 'B' ? 2.6 : 3.8,
    });
  }
  return reps;
}

function createSeededHistory(): SetSummary[] {
  return [
    {
      id: 'seed-w4-set6',
      setNumber: 6,
      setId: 6,
      dateIso: '2026-12-13T18:10:00Z',
      displayDate: 'Dec 13',
      exerciseName: 'Lat Pulldown',
      mode: 'A',
      pulleyK: 1,
      tLeadSec: 0.4,
      repTarget: 10,
      repsCompleted: 10,
      executionScorePct: 100,
      tutSec: 38.4,
      avgAsiPct: 6.8,
      peakPrelIndex: 148,
      brakeCueCount: 0,
      brakeCueReps: [],
      asiAlertReps: [],
      peakLeftN: 128.4,
      peakRightN: 137.8,
      syncSource: 'LIVE',
      ackedVia0xA4: false,
      reps: buildSeededReps(10, 'A', 114, 122, 6.8, null),
    },
    {
      id: 'seed-w4-set5',
      setNumber: 5,
      setId: 5,
      dateIso: '2026-12-10T17:45:00Z',
      displayDate: 'Dec 10',
      exerciseName: 'Smith Bench Press',
      mode: 'B',
      pulleyK: 1,
      tLeadSec: 0.4,
      repTarget: 10,
      repsCompleted: 10,
      executionScorePct: 100,
      tutSec: 27.0,
      avgAsiPct: 8.1,
      peakPrelIndex: 0,
      brakeCueCount: 0,
      brakeCueReps: [],
      asiAlertReps: [],
      peakLeftN: 132.0,
      peakRightN: 143.6,
      syncSource: 'FLASH_SYNC',
      ackedVia0xA4: true,
      reps: buildSeededReps(10, 'B', 118, 128, 8.1, null),
    },
    {
      id: 'seed-w3-set4',
      setNumber: 4,
      setId: 4,
      dateIso: '2026-12-06T16:20:00Z',
      displayDate: 'Dec 06',
      exerciseName: 'Seated Cable Row',
      mode: 'A',
      pulleyK: 2,
      tLeadSec: 0.4,
      repTarget: 10,
      repsCompleted: 10,
      executionScorePct: 90,
      tutSec: 40.2,
      avgAsiPct: 10.1,
      peakPrelIndex: 152,
      brakeCueCount: 1,
      brakeCueReps: [10],
      asiAlertReps: [10],
      peakLeftN: 118.0,
      peakRightN: 136.4,
      syncSource: 'LIVE',
      ackedVia0xA4: false,
      reps: buildSeededReps(10, 'A', 112, 124, 15.8, 10),
    },
    {
      id: 'seed-w2-set3',
      setNumber: 3,
      setId: 3,
      dateIso: '2026-11-29T19:05:00Z',
      displayDate: 'Nov 29',
      exerciseName: 'Lat Pulldown',
      mode: 'A',
      pulleyK: 1,
      tLeadSec: 0.38,
      repTarget: 10,
      repsCompleted: 10,
      executionScorePct: 80,
      tutSec: 36.8,
      avgAsiPct: 12.4,
      peakPrelIndex: 142,
      brakeCueCount: 1,
      brakeCueReps: [9],
      asiAlertReps: [9, 10],
      peakLeftN: 115.0,
      peakRightN: 138.2,
      syncSource: 'FLASH_SYNC',
      ackedVia0xA4: true,
      reps: buildSeededReps(10, 'A', 110, 126, 16.4, 9),
    },
    {
      id: 'seed-w1-set2',
      setNumber: 2,
      setId: 2,
      dateIso: '2026-11-22T18:30:00Z',
      displayDate: 'Nov 22',
      exerciseName: 'Smith Shoulder Press',
      mode: 'B',
      pulleyK: 1,
      tLeadSec: 0.4,
      repTarget: 8,
      repsCompleted: 8,
      executionScorePct: 63,
      tutSec: 21.5,
      avgAsiPct: 15.6,
      peakPrelIndex: 0,
      brakeCueCount: 0,
      brakeCueReps: [],
      asiAlertReps: [6, 7, 8],
      peakLeftN: 104.2,
      peakRightN: 132.5,
      syncSource: 'LIVE',
      ackedVia0xA4: false,
      reps: buildSeededReps(8, 'B', 98, 122, 17.8, null),
    },
    {
      id: 'seed-w1-set1',
      setNumber: 1,
      setId: 1,
      dateIso: '2026-11-16T17:15:00Z',
      displayDate: 'Nov 16',
      exerciseName: 'Lat Pulldown',
      mode: 'A',
      pulleyK: 1,
      tLeadSec: 0.35,
      repTarget: 10,
      repsCompleted: 10,
      executionScorePct: 50,
      tutSec: 34.0,
      avgAsiPct: 18.2,
      peakPrelIndex: 136,
      brakeCueCount: 2,
      brakeCueReps: [8, 10],
      asiAlertReps: [6, 7, 8, 9, 10],
      peakLeftN: 106.0,
      peakRightN: 141.0,
      syncSource: 'LIVE',
      ackedVia0xA4: false,
      reps: buildSeededReps(10, 'A', 102, 130, 21.4, 10),
    },
  ];
}

function loadPersistedHistory(): SetSummary[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return createSeededHistory();
    const parsed = JSON.parse(raw) as SetSummary[];
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Fallback to seeded data on corrupted storage
  }
  return createSeededHistory();
}

function createEmptySetSummary(
  exerciseName: string,
  mode: HardwareMode,
  pulleyK: PulleyRatio,
  tLeadSec: number,
  repTarget: number
): SetSummary {
  const nowIso = new Date().toISOString();
  return {
    id: 'empty-set',
    setNumber: 0,
    setId: 0,
    dateIso: nowIso,
    displayDate: nowIso.slice(0, 10),
    exerciseName,
    mode,
    pulleyK,
    tLeadSec,
    repTarget,
    repsCompleted: 0,
    executionScorePct: 0,
    tutSec: 0,
    avgAsiPct: 0,
    peakPrelIndex: 0,
    brakeCueCount: 0,
    brakeCueReps: [],
    asiAlertReps: [],
    peakLeftN: 0,
    peakRightN: 0,
    syncSource: 'LIVE',
    ackedVia0xA4: false,
    reps: [],
  };
}

interface ActiveRepAccumulator {
  inRep: boolean;
  phase: RepPhase;
  repStartMs: number;
  eccentricStartMs: number | null;
  peakHeightMm: number;
  peakMeanForceN: number;
  sumLeftN: number;
  sumRightN: number;
  peakLeftN: number;
  peakRightN: number;
  sumSignedAsi: number;
  asiSampleCount: number;
  peakAbsAsi: number;
  minVelStackMs: number;
  brakeCueTriggered: boolean;
  peakPrelIndex: number;
  sampleCount: number;
}

function createEmptyRepAccumulator(): ActiveRepAccumulator {
  return {
    inRep: false,
    phase: 'IDLE',
    repStartMs: 0,
    eccentricStartMs: null,
    peakHeightMm: 0,
    peakMeanForceN: 0,
    sumLeftN: 0,
    sumRightN: 0,
    peakLeftN: 0,
    peakRightN: 0,
    sumSignedAsi: 0,
    asiSampleCount: 0,
    peakAbsAsi: 0,
    minVelStackMs: 0,
    brakeCueTriggered: false,
    peakPrelIndex: 0,
    sampleCount: 0,
  };
}

interface SegmentationEngineState {
  setActive: boolean;
  isPaused: boolean;
  setStartMs: number;
  lastFrameMs: number;
  tutAccumMs: number;
  releaseStartMs: number | null;
  stallStartMs: number | null;
  recentVelsMms: number[];
  completedReps: RepMetric[];
  repAcc: ActiveRepAccumulator;
  lastEccentricDurationSec: number;
  currentPhase: RepPhase;
}

function createInitialEngine(): SegmentationEngineState {
  return {
    setActive: false,
    isPaused: false,
    setStartMs: 0,
    lastFrameMs: 0,
    tutAccumMs: 0,
    releaseStartMs: null,
    stallStartMs: null,
    recentVelsMms: [],
    completedReps: [],
    repAcc: createEmptyRepAccumulator(),
    lastEccentricDurationSec: 2.8,
    currentPhase: 'IDLE',
  };
}

export interface HudSnapshot {
  setActive: boolean;
  isPaused: boolean;
  repsCompleted: number;
  tutSec: number;
  currentPhase: RepPhase;
  lastEccentricDurationSec: number;
  releaseHoldProgress: number;
  stallCueActive: boolean;
}

export function useWorkoutStore() {
  const bleSupport: BleSupportInfo = useMemo(() => detectBleSupport(), []);

  const [language, setLanguageState] = useState<Language>(() => loadInitialLanguage());
  const [viewMode, setViewMode] = useState<ViewMode>('simple');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [justCompletedSetId, setJustCompletedSetId] = useState<string | null>(null);

  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('DISCONNECTED');
  const [statusMessage, setStatusMessage] = useState<string>(
    'Ready — Pair GripPulse hardware or launch 20 Hz Demo Simulator'
  );
  const [deviceName, setDeviceName] = useState<string>('GripPulse Host');
  const [reconnectSecondsLeft, setReconnectSecondsLeft] = useState<number>(3);
  const [bufferedFlashCount, setBufferedFlashCount] = useState<number>(0);

  const [latestFrame, setLatestFrame] = useState<TelemetryFrame | null>(null);
  const [packetStats, setPacketStats] = useState<PacketStats>({
    rxCount: 0,
    droppedCount: 0,
    crcErrorCount: 0,
    lastSeq: null,
    hzEstimate: 0,
  });
  const [lastCrcErrorHex, setLastCrcErrorHex] = useState<string | null>(null);
  const [commandLogs, setCommandLogs] = useState<ControlCommandLog[]>([]);

  // Pre-set configuration & interactive preset state
  const [selectedPresetId, setSelectedPresetId] = useState<string>('lat-pulldown');
  const [presetModeOverride, setPresetModeOverride] = useState<HardwareMode | null>(null);
  const [presetPdfOverrideActive, setPresetPdfOverrideActive] = useState<boolean>(false);
  const [presetSelectedAtIso, setPresetSelectedAtIso] = useState<string>('');
  const [pulleyK, setPulleyKState] = useState<PulleyRatio>(1);
  const [bleAutoPause, setBleAutoPauseState] = useState<boolean>(true);
  const [tLeadSec, setTLeadSecState] = useState<number>(0.4);
  const [setTarget, setSetTargetState] = useState<number>(4);
  const [completedSessionSets, setCompletedSessionSets] = useState<number>(0);
  const [restDurationSec, setRestDurationSecState] = useState<number>(90);
  const [restStatus, setRestStatus] = useState<'IDLE' | 'COUNTING' | 'DONE'>('IDLE');
  const [restRemainingSec, setRestRemainingSec] = useState<number>(0);
  const [restTotalSec, setRestTotalSec] = useState<number>(90);
  const [repTarget, setRepTargetState] = useState<number>(12);
  const [exerciseName, setExerciseName] = useState<string>('Lat Pulldown');
  const [tareLocked, setTareLocked] = useState<boolean>(true);
  const [tareCountdownSec, setTareCountdownSec] = useState<number | null>(null);

  // Simulator parameters
  const [simPreset, setSimPresetState] = useState<SimulatorPreset>('ASYM_RIGHT');
  const lastModeASimPresetRef = useRef<SimulatorPreset>('ASYM_RIGHT');
  const [lowBatterySim, setLowBatterySimState] = useState<boolean>(false);

  // Workout history & active diagnostic set
  const [workoutHistory, setWorkoutHistory] = useState<SetSummary[]>(() =>
    loadPersistedHistory()
  );
  const workoutHistoryRef = useRef<SetSummary[]>(workoutHistory);
  const [lastBackupIso, setLastBackupIso] = useState<string | null>(() => loadLastBackupIso());
  const [selectedSetId, setSelectedSetId] = useState<string>(
    () => loadPersistedHistory()[0]?.id ?? 'seed-w4-set6'
  );

  const [hudSnapshot, setHudSnapshot] = useState<HudSnapshot>({
    setActive: false,
    isPaused: false,
    repsCompleted: 0,
    tutSec: 0,
    currentPhase: 'IDLE',
    lastEccentricDurationSec: 2.8,
    releaseHoldProgress: 0,
    stallCueActive: false,
  });

  // Mutable refs for real-time 20 Hz frame loop
  const sessionBootIdRef = useRef<string>('boot0');
  const syncedReplayKeysRef = useRef<Set<string>>(new Set());
  const engineRef = useRef<SegmentationEngineState>(createInitialEngine());
  const statsRef = useRef<PacketStats>({
    rxCount: 0,
    droppedCount: 0,
    crcErrorCount: 0,
    lastSeq: null,
    hzEstimate: 0,
  });
  const hzWindowTimesRef = useRef<number[]>([]);
  const lastStatsUiUpdateMsRef = useRef<number>(0);
  const configRef = useRef({
    pulleyK: 1 as PulleyRatio,
    tLeadSec: 0.4,
    repTarget: 12,
    exerciseName: 'Lat Pulldown',
    tareLocked: true,
    simPreset: 'ASYM_RIGHT' as SimulatorPreset,
  });
  const bleManagerRef = useRef<GripPulseBleManager | null>(null);
  const tareTimerRef = useRef<number | null>(null);
  const setTargetRef = useRef<number>(4);
  const completedSessionSetsRef = useRef<number>(0);
  const restDurationSecRef = useRef<number>(90);
  const restTotalSecRef = useRef<number>(90);
  const restEndAtMsRef = useRef<number | null>(null);
  const restIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    setTargetRef.current = setTarget;
  }, [setTarget]);

  useEffect(() => {
    completedSessionSetsRef.current = completedSessionSets;
  }, [completedSessionSets]);

  useEffect(() => {
    restDurationSecRef.current = restDurationSec;
  }, [restDurationSec]);

  useEffect(() => {
    restTotalSecRef.current = restTotalSec;
  }, [restTotalSec]);

  const stopRestInterval = useCallback(() => {
    if (restIntervalRef.current !== null) {
      window.clearInterval(restIntervalRef.current);
      restIntervalRef.current = null;
    }
  }, []);

  const ensureRestTickRunning = useCallback(() => {
    if (restIntervalRef.current !== null) return;
    restIntervalRef.current = window.setInterval(() => {
      const endMs = restEndAtMsRef.current;
      if (endMs === null) {
        stopRestInterval();
        return;
      }
      const remaining = Math.max(0, Math.ceil((endMs - Date.now()) / 1000));
      setRestRemainingSec((prev) => (prev === remaining ? prev : remaining));
      if (remaining <= 0) {
        stopRestInterval();
        restEndAtMsRef.current = null;
        setRestStatus('DONE');
        try {
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate([120, 60, 120]);
          }
        } catch {
          // Ignore unsupported vibration permission/environment errors
        }
      }
    }, 250);
  }, [stopRestInterval]);

  const clearRestTimerInternal = useCallback(() => {
    stopRestInterval();
    restEndAtMsRef.current = null;
    setRestStatus('IDLE');
    setRestRemainingSec(0);
  }, [stopRestInterval]);

  const startRestTimerInternal = useCallback(
    (durationSec: number) => {
      const clamped = Math.max(REST_MIN_SEC, Math.min(REST_MAX_SEC, Math.round(durationSec)));
      if (clamped <= 0) {
        clearRestTimerInternal();
        return;
      }
      stopRestInterval();
      restTotalSecRef.current = clamped;
      setRestTotalSec(clamped);
      setRestRemainingSec(clamped);
      setRestStatus('COUNTING');
      restEndAtMsRef.current = Date.now() + clamped * 1000;
      ensureRestTickRunning();
    },
    [clearRestTimerInternal, ensureRestTickRunning, stopRestInterval]
  );

  // Persist history safely & keep ref synced for synchronous import merge stats
  useEffect(() => {
    workoutHistoryRef.current = workoutHistory;
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(workoutHistory));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [workoutHistory]);

  // Sync HTML lang / dataset.lang & persist choice
  useEffect(() => {
    document.documentElement.lang = language === 'zh-Hant' ? 'zh-Hant' : 'en';
    document.documentElement.dataset.lang = language;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [language]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'en' ? 'zh-Hant' : 'en'));
  }, []);

  const buildSetSummaryFromReps = useCallback(
    (
      reps: RepMetric[],
      mode: HardwareMode,
      tutSec: number,
      setIdNum: number,
      syncSource: 'LIVE' | 'FLASH_SYNC',
      ackedVia0xA4: boolean,
      customId?: string
    ): SetSummary => {
      const nextNum = workoutHistory.length + 1;
      const safeReps = reps.length > 0 ? reps : [];
      const withinLimitCount = safeReps.filter((r) => !r.exceededAsi).length;
      const executionScorePct =
        safeReps.length > 0 ? Math.round((withinLimitCount / safeReps.length) * 100) : 100;

      const avgAsiPct =
        safeReps.length > 0
          ? Math.round(
              (safeReps.reduce((acc, r) => acc + Math.abs(r.avgAsiPct), 0) / safeReps.length) *
                10
            ) / 10
          : 0;

      const peakLeftN =
        safeReps.length > 0
          ? Math.max(...safeReps.map((r) => r.peakLeftN))
          : 0;
      const peakRightN =
        safeReps.length > 0
          ? Math.max(...safeReps.map((r) => r.peakRightN))
          : 0;

      const brakeCueReps =
        mode === 'A'
          ? safeReps.filter((r) => r.brakeCueTriggered).map((r) => r.repNumber)
          : [];
      const asiAlertReps = safeReps
        .filter((r) => r.exceededAsi)
        .map((r) => r.repNumber);
      const peakPrelIndex =
        mode === 'A' && safeReps.length > 0
          ? Math.max(...safeReps.map((r) => r.peakPrelIndex))
          : 0;

      const now = new Date();
      const displayDate = now.toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
      });

      const matchedPreset = findPresetByName(configRef.current.exerciseName);
      const resolvedExercise =
        matchedPreset && matchedPreset.mode === mode
          ? matchedPreset.enName
          : mode === 'B'
          ? 'Smith Bench Press'
          : 'Lat Pulldown';

      return {
        id: customId ?? `live-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
        setNumber: nextNum,
        setId: setIdNum,
        dateIso: now.toISOString(),
        displayDate,
        exerciseName: resolvedExercise,
        mode,
        pulleyK: configRef.current.pulleyK,
        tLeadSec: configRef.current.tLeadSec,
        repTarget: configRef.current.repTarget,
        repsCompleted: safeReps.length,
        executionScorePct,
        tutSec: Math.round(tutSec * 10) / 10,
        avgAsiPct,
        peakPrelIndex,
        brakeCueCount: brakeCueReps.length,
        brakeCueReps,
        asiAlertReps,
        peakLeftN: Math.round(peakLeftN * 10) / 10,
        peakRightN: Math.round(peakRightN * 10) / 10,
        syncSource,
        ackedVia0xA4,
        reps: safeReps,
      };
    },
    [workoutHistory.length]
  );

  const commitActiveSetToHistory = useCallback(
    (frameModeHint?: HardwareMode, frameSetIdHint?: number) => {
      const eng = engineRef.current;
      if (!eng.setActive && eng.completedReps.length === 0) return;

      const repsToSave = [...eng.completedReps];
      // If user stops mid-rep and no completed rep exists yet, save partial rep if meaningful force occurred
      if (repsToSave.length === 0 && eng.repAcc.sampleCount >= 4 && eng.repAcc.peakLeftN > 10) {
        const acc = eng.repAcc;
        const avgL = acc.sumLeftN / acc.sampleCount;
        const avgR = acc.sumRightN / acc.sampleCount;
        const avgAsi = acc.asiSampleCount > 0 ? acc.sumSignedAsi / acc.asiSampleCount : 0;
        const mode: HardwareMode = frameModeHint ?? (configRef.current.simPreset === 'MODE_B' ? 'B' : 'A');
        const repDur = Math.max(0.8, (Date.now() - acc.repStartMs) / 1000);
        repsToSave.push({
          repNumber: 1,
          avgLeftN: Math.round(avgL * 10) / 10,
          avgRightN: Math.round(avgR * 10) / 10,
          peakLeftN: Math.round(acc.peakLeftN * 10) / 10,
          peakRightN: Math.round(acc.peakRightN * 10) / 10,
          avgAsiPct: Math.round(avgAsi * 10) / 10,
          peakAsiPct: Math.round(acc.peakAbsAsi * 10) / 10,
          exceededAsi: acc.peakAbsAsi > BIOMECHANICS.ASI_THRESHOLD_PCT,
          eccentricDurationSec:
            mode === 'A'
              ? Math.round(
                  (acc.eccentricStartMs
                    ? (Date.now() - acc.eccentricStartMs) / 1000
                    : repDur * 0.6) * 10
                ) / 10
              : 0,
          minVelStackMs: mode === 'A' ? Math.round(acc.minVelStackMs * 100) / 100 : 0,
          brakeCueTriggered: mode === 'A' ? acc.brakeCueTriggered : false,
          peakPrelIndex: mode === 'A' ? Math.round(acc.peakPrelIndex) : 0,
          tutSec: Math.round(repDur * 10) / 10,
        });
      }

      const resolvedMode: HardwareMode =
        frameModeHint ?? (configRef.current.simPreset === 'MODE_B' ? 'B' : 'A');
      const tutSec = Math.max(eng.tutAccumMs / 1000, repsToSave.reduce((a, r) => a + r.tutSec, 0));

      const summary = buildSetSummaryFromReps(
        repsToSave,
        resolvedMode,
        tutSec,
        frameSetIdHint ?? (workoutHistory.length + 1) % 16,
        'LIVE',
        false
      );

      eng.setActive = false;
      eng.isPaused = false;
      eng.releaseStartMs = null;
      eng.stallStartMs = null;

      setHudSnapshot({
        setActive: false,
        isPaused: false,
        repsCompleted: repsToSave.length,
        tutSec: summary.tutSec,
        currentPhase: 'IDLE',
        lastEccentricDurationSec: eng.lastEccentricDurationSec,
        releaseHoldProgress: 0,
        stallCueActive: false,
      });

      setWorkoutHistory((prev) => [summary, ...prev]);
      setPresetPdfOverrideActive(false);
      setSelectedSetId(summary.id);
      setJustCompletedSetId(summary.id);

      const nextSessionSets = completedSessionSetsRef.current + 1;
      completedSessionSetsRef.current = nextSessionSets;
      setCompletedSessionSets(nextSessionSets);

      const currentSetTarget = setTargetRef.current;
      if (
        restDurationSecRef.current > 0 &&
        (currentSetTarget === 0 || nextSessionSets < currentSetTarget)
      ) {
        startRestTimerInternal(restDurationSecRef.current);
      } else {
        clearRestTimerInternal();
      }
    },
    [buildSetSummaryFromReps, clearRestTimerInternal, startRestTimerInternal, workoutHistory.length]
  );

  const commitRef = useRef(commitActiveSetToHistory);
  useEffect(() => {
    commitRef.current = commitActiveSetToHistory;
  }, [commitActiveSetToHistory]);

  const handleFlashReplayFrame = useCallback(
    (frame: TelemetryFrame) => {
      const dedupKey = `${sessionBootIdRef.current}-set-${frame.setId}`;

      // Always send 0xA4 ACK for valid replay frame so Host/Glove can erase slot
      void bleManagerRef.current?.sendCommand(
        0xa4,
        frame.setId,
        0,
        `0xA4 ACK Flash Set #${frame.setId}`
      );

      if (syncedReplayKeysRef.current.has(dedupKey)) return;
      syncedReplayKeysRef.current.add(dedupKey);

      const repCount = frame.mode === 'B' ? 8 : 10;
      const baseLeft = Math.max(60, frame.forceLeftN);
      const baseRight = Math.max(60, frame.forceRightN);
      const asiEnd = Math.max(4.5, Math.abs(frame.asiPct));
      const reps = buildSeededReps(
        repCount,
        frame.mode,
        baseLeft,
        baseRight,
        asiEnd,
        frame.mode === 'A' && frame.brakeCue ? repCount : null
      );

      const summary = buildSetSummaryFromReps(
        reps,
        frame.mode,
        repCount * (frame.mode === 'B' ? 2.6 : 3.7),
        frame.setId,
        'FLASH_SYNC',
        true,
        dedupKey
      );

      setWorkoutHistory((prev) => {
        if (prev.some((s) => s.id === dedupKey)) return prev;
        return [summary, ...prev];
      });
    },
    [buildSetSummaryFromReps]
  );

  const replayHandlerRef = useRef(handleFlashReplayFrame);
  useEffect(() => {
    replayHandlerRef.current = handleFlashReplayFrame;
  }, [handleFlashReplayFrame]);

  const processTelemetryFrame = useCallback((frame: TelemetryFrame) => {
    setLatestFrame(frame);
    setBufferedFlashCount((prev) => (prev === frame.cachedSets ? prev : frame.cachedSets));

    // Update packet stats
    const st = statsRef.current;
    let droppedDelta = 0;
    if (st.lastSeq !== null) {
      const diff = (frame.seq - st.lastSeq + 256) % 256;
      if (diff > 1 && diff < 32) {
        droppedDelta = diff - 1;
      }
    }
    const times = hzWindowTimesRef.current;
    times.push(frame.timestampMs);
    while (times.length > 0 && frame.timestampMs - times[0] > 1500) {
      times.shift();
    }
    const hz =
      times.length >= 2
        ? Math.round(((times.length - 1) / ((times[times.length - 1] - times[0]) / 1000)) * 10) / 10
        : 20.0;

    statsRef.current = {
      rxCount: st.rxCount + 1,
      droppedCount: st.droppedCount + droppedDelta,
      crcErrorCount: st.crcErrorCount,
      lastSeq: frame.seq,
      hzEstimate: hz,
    };
    if (
      statsRef.current.rxCount <= 2 ||
      frame.timestampMs - lastStatsUiUpdateMsRef.current >= 250
    ) {
      lastStatsUiUpdateMsRef.current = frame.timestampMs;
      setPacketStats(statsRef.current);
    }

    if (frame.isCachedReplay) {
      replayHandlerRef.current(frame);
    }

    // Active set rep segmentation & end-of-set detection
    const eng = engineRef.current;
    if (!eng.setActive || eng.isPaused) return;

    const dtMs =
      eng.lastFrameMs > 0 ? Math.min(250, Math.max(10, frame.timestampMs - eng.lastFrameMs)) : 50;
    eng.lastFrameMs = frame.timestampMs;

    const maxF = Math.max(frame.forceLeftN, frame.forceRightN);
    const meanF = (frame.forceLeftN + frame.forceRightN) / 2;

    if (maxF >= BIOMECHANICS.FORCE_DEADBAND_N) {
      eng.tutAccumMs += dtMs;
    }

    // Mode A 10-sample moving average stall guard
    let stallCueActive = false;
    if (frame.mode === 'A') {
      eng.recentVelsMms.push(frame.velStackMms);
      if (eng.recentVelsMms.length > 10) eng.recentVelsMms.shift();
      const vAvg10 =
        eng.recentVelsMms.reduce((a, b) => a + b, 0) / Math.max(1, eng.recentVelsMms.length);
      if (frame.heightMm > 50 && Math.abs(vAvg10) < 20 && maxF > BIOMECHANICS.FORCE_DEADBAND_N) {
        if (eng.stallStartMs === null) eng.stallStartMs = frame.timestampMs;
        if (frame.timestampMs - eng.stallStartMs > 10000) stallCueActive = true;
      } else {
        eng.stallStartMs = null;
      }
    } else {
      eng.stallStartMs = null;
    }

    // End-of-set detection: F < 2.0 N sustained for 3.0 s after >= 1 rep
    let releaseHoldProgress = 0;
    if (eng.completedReps.length > 0 && maxF < BIOMECHANICS.END_OF_SET_FORCE_N) {
      if (eng.releaseStartMs === null) eng.releaseStartMs = frame.timestampMs;
      const elapsedRelease = frame.timestampMs - eng.releaseStartMs;
      releaseHoldProgress = Math.min(1, elapsedRelease / BIOMECHANICS.END_OF_SET_HOLD_MS);
      if (elapsedRelease >= BIOMECHANICS.END_OF_SET_HOLD_MS) {
        commitRef.current(frame.mode, frame.setId);
        return;
      }
    } else {
      eng.releaseStartMs = null;
    }

    // Rep segmentation FSM
    const acc = eng.repAcc;
    const finalizeCurrentRep = () => {
      if (acc.sampleCount < 3) {
        eng.repAcc = createEmptyRepAccumulator();
        eng.currentPhase = 'IDLE';
        return;
      }
      const nextRepNumber = eng.completedReps.length + 1;
      const avgLeft = acc.sumLeftN / acc.sampleCount;
      const avgRight = acc.sumRightN / acc.sampleCount;
      const avgAsi = acc.asiSampleCount > 0 ? acc.sumSignedAsi / acc.asiSampleCount : 0;
      const totalDur = Math.max(0.6, (frame.timestampMs - acc.repStartMs) / 1000);
      const eccDur =
        frame.mode === 'A' && acc.eccentricStartMs !== null
          ? Math.max(0.4, (frame.timestampMs - acc.eccentricStartMs) / 1000)
          : 0;

      if (frame.mode === 'A' && eccDur > 0) {
        eng.lastEccentricDurationSec = Math.round(eccDur * 10) / 10;
      }

      const rep: RepMetric = {
        repNumber: nextRepNumber,
        avgLeftN: Math.round(avgLeft * 10) / 10,
        avgRightN: Math.round(avgRight * 10) / 10,
        peakLeftN: Math.round(acc.peakLeftN * 10) / 10,
        peakRightN: Math.round(acc.peakRightN * 10) / 10,
        avgAsiPct: Math.round(avgAsi * 10) / 10,
        peakAsiPct: Math.round(acc.peakAbsAsi * 10) / 10,
        exceededAsi: acc.peakAbsAsi > BIOMECHANICS.ASI_THRESHOLD_PCT,
        eccentricDurationSec: frame.mode === 'A' ? Math.round(eccDur * 10) / 10 : 0,
        minVelStackMs: frame.mode === 'A' ? Math.round(acc.minVelStackMs * 100) / 100 : 0,
        brakeCueTriggered: frame.mode === 'A' ? acc.brakeCueTriggered : false,
        peakPrelIndex: frame.mode === 'A' ? Math.round(acc.peakPrelIndex) : 0,
        tutSec: Math.round(totalDur * 10) / 10,
      };

      eng.completedReps.push(rep);
      eng.repAcc = createEmptyRepAccumulator();
      eng.currentPhase = 'IDLE';
    };

    const accumulateSample = () => {
      acc.sampleCount += 1;
      acc.sumLeftN += frame.forceLeftN;
      acc.sumRightN += frame.forceRightN;
      if (frame.forceLeftN > acc.peakLeftN) acc.peakLeftN = frame.forceLeftN;
      if (frame.forceRightN > acc.peakRightN) acc.peakRightN = frame.forceRightN;

      if (maxF >= BIOMECHANICS.FORCE_DEADBAND_N) {
        acc.sumSignedAsi += frame.asiPct;
        acc.asiSampleCount += 1;
        const absAsi = Math.abs(frame.asiPct);
        if (absAsi > acc.peakAbsAsi) acc.peakAbsAsi = absAsi;
      }

      if (frame.mode === 'A') {
        const velStackMs = frame.velStackMms / 1000;
        if (velStackMs < acc.minVelStackMs) acc.minVelStackMs = velStackMs;
        if (frame.brakeCue) acc.brakeCueTriggered = true;

        const vHandleMs = velStackMs * frame.pulleyK;
        if (vHandleMs > 0) {
          const pRel = Math.max(frame.forceLeftN * vHandleMs, frame.forceRightN * vHandleMs);
          if (pRel > acc.peakPrelIndex) acc.peakPrelIndex = pRel;
        }
      }
    };

    if (frame.mode === 'A') {
      if (!acc.inRep) {
        if (frame.heightMm >= 75 && frame.velStackMms > 40) {
          acc.inRep = true;
          acc.phase = 'CONCENTRIC';
          acc.repStartMs = frame.timestampMs;
          acc.peakHeightMm = frame.heightMm;
          eng.currentPhase = 'CONCENTRIC';
          accumulateSample();
        }
      } else {
        if (frame.heightMm > acc.peakHeightMm) acc.peakHeightMm = frame.heightMm;
        accumulateSample();

        if (
          acc.phase === 'CONCENTRIC' &&
          acc.peakHeightMm >= 160 &&
          frame.heightMm <= acc.peakHeightMm - 35 &&
          frame.velStackMms < -30
        ) {
          acc.phase = 'ECCENTRIC';
          acc.eccentricStartMs = frame.timestampMs;
          eng.currentPhase = 'ECCENTRIC';
        } else if (acc.phase === 'ECCENTRIC' && frame.heightMm <= 55) {
          finalizeCurrentRep();
        }
      }
    } else {
      // Mode B: force-threshold segmentation (no height/velocity sensors)
      if (!acc.inRep) {
        if (meanF >= 82) {
          acc.inRep = true;
          acc.phase = 'CONCENTRIC';
          acc.repStartMs = frame.timestampMs;
          acc.peakMeanForceN = meanF;
          eng.currentPhase = 'CONCENTRIC';
          accumulateSample();
        }
      } else {
        if (meanF > acc.peakMeanForceN) acc.peakMeanForceN = meanF;
        accumulateSample();

        if (acc.phase === 'CONCENTRIC' && meanF <= acc.peakMeanForceN - 18) {
          acc.phase = 'ECCENTRIC';
          eng.currentPhase = 'ECCENTRIC';
        } else if (acc.phase === 'ECCENTRIC' && acc.peakMeanForceN >= 95 && meanF <= 52) {
          finalizeCurrentRep();
        }
      }
    }

    const nextTutSec = Math.round((eng.tutAccumMs / 1000) * 10) / 10;
    const roundedRelease = Math.round(releaseHoldProgress * 20) / 20;
    setHudSnapshot((prev) => {
      if (
        prev.setActive === eng.setActive &&
        prev.isPaused === eng.isPaused &&
        prev.repsCompleted === eng.completedReps.length &&
        prev.tutSec === nextTutSec &&
        prev.currentPhase === eng.currentPhase &&
        prev.lastEccentricDurationSec === eng.lastEccentricDurationSec &&
        prev.releaseHoldProgress === roundedRelease &&
        prev.stallCueActive === stallCueActive
      ) {
        return prev;
      }
      return {
        setActive: eng.setActive,
        isPaused: eng.isPaused,
        repsCompleted: eng.completedReps.length,
        tutSec: nextTutSec,
        currentPhase: eng.currentPhase,
        lastEccentricDurationSec: eng.lastEccentricDurationSec,
        releaseHoldProgress: roundedRelease,
        stallCueActive,
      };
    });
  }, []);

  const frameHandlerRef = useRef(processTelemetryFrame);
  useEffect(() => {
    frameHandlerRef.current = processTelemetryFrame;
  }, [processTelemetryFrame]);

  // Initialize singleton BLE Manager once
  useEffect(() => {
    sessionBootIdRef.current = `boot-${Date.now().toString(36)}`;
    const manager = new GripPulseBleManager({
      onFrame: (frame) => frameHandlerRef.current(frame),
      onCrcError: (rawHex) => {
        statsRef.current = {
          ...statsRef.current,
          crcErrorCount: statsRef.current.crcErrorCount + 1,
        };
        setPacketStats(statsRef.current);
        setLastCrcErrorHex(rawHex);
      },
      onConnectionChange: (status, message, name) => {
        setConnectionStatus(status);
        setStatusMessage(message);
        if (name) setDeviceName(name);
      },
      onCommandSent: (log) => {
        setCommandLogs((prev) => [log, ...prev.slice(0, 14)]);
      },
      onReconnectTick: (secondsLeft) => {
        setReconnectSecondsLeft(secondsLeft);
      },
      onFlashCountChange: (count) => {
        setBufferedFlashCount(count);
      },
    });

    bleManagerRef.current = manager;
    return () => {
      if (tareTimerRef.current !== null) window.clearInterval(tareTimerRef.current);
      if (restIntervalRef.current !== null) window.clearInterval(restIntervalRef.current);
      manager.dispose();
      bleManagerRef.current = null;
    };
  }, []);

  const selectedPreset = useMemo(
    () => findPresetById(selectedPresetId) ?? EXERCISE_PRESETS[0],
    [selectedPresetId]
  );

  // Derived active hardware mode (preset override ensures instant Mode B adaptation)
  const activeMode: HardwareMode =
    connectionStatus === 'BLE_LIVE'
      ? presetModeOverride === 'B'
        ? 'B'
        : latestFrame?.mode ?? presetModeOverride ?? 'A'
      : presetModeOverride ?? latestFrame?.mode ?? (simPreset === 'MODE_B' ? 'B' : 'A');

  const emptySetFallback = useMemo(
    () => createEmptySetSummary(exerciseName, activeMode, pulleyK, tLeadSec, repTarget),
    [activeMode, exerciseName, pulleyK, repTarget, tLeadSec]
  );

  const baseSelectedSet: SetSummary =
    workoutHistory.find((s) => s.id === selectedSetId) ??
    workoutHistory[0] ??
    emptySetFallback;

  const selectedSet: SetSummary = useMemo(() => {
    if (!presetPdfOverrideActive) return baseSelectedSet;
    const targetMode = selectedPreset.mode;
    const previewReps =
      targetMode === 'B'
        ? baseSelectedSet.reps.map((r) => ({
            ...r,
            eccentricDurationSec: 0,
            minVelStackMs: 0,
            brakeCueTriggered: false,
            peakPrelIndex: 0,
          }))
        : baseSelectedSet.reps;
    return {
      ...baseSelectedSet,
      setNumber: workoutHistory.length + 1,
      dateIso: presetSelectedAtIso || baseSelectedSet.dateIso,
      exerciseName: selectedPreset.enName,
      mode: targetMode,
      pulleyK: targetMode === 'A' ? pulleyK : 1,
      repTarget,
      brakeCueCount: targetMode === 'B' ? 0 : baseSelectedSet.brakeCueCount,
      brakeCueReps: targetMode === 'B' ? [] : baseSelectedSet.brakeCueReps,
      peakPrelIndex: targetMode === 'B' ? 0 : baseSelectedSet.peakPrelIndex,
      reps: previewReps,
    };
  }, [
    baseSelectedSet,
    presetPdfOverrideActive,
    presetSelectedAtIso,
    pulleyK,
    repTarget,
    selectedPreset,
    workoutHistory.length,
  ]);

  const selectHistorySetId = useCallback((id: string) => {
    setPresetPdfOverrideActive(false);
    setSelectedSetId(id);
  }, []);

  // Actions
  const connectBle = useCallback(async () => {
    await bleManagerRef.current?.connectBle();
  }, []);

  const startSimulator = useCallback(() => {
    bleManagerRef.current?.startSimulator();
  }, []);

  const stopSimulator = useCallback(() => {
    bleManagerRef.current?.stopSimulator();
  }, []);

  const disconnect = useCallback(() => {
    bleManagerRef.current?.disconnect();
  }, []);

  const setPulleyRatio = useCallback((k: PulleyRatio) => {
    setPulleyKState(k);
    configRef.current.pulleyK = k;
    bleManagerRef.current?.updateSimConfig({ pulleyK: k });
    void bleManagerRef.current?.sendCommand(
      0xa2,
      k,
      configRef.current.repTarget,
      `0xA2 Set Pulley k=${k} (${k === 1 ? '1:1' : '2:1'})`
    );
  }, []);

  const setBleAutoPause = useCallback((enabled: boolean) => {
    setBleAutoPauseState(enabled);
    void bleManagerRef.current?.sendCommand(
      0xa3,
      enabled ? 1 : 0,
      configRef.current.repTarget,
      `0xA3 Mid-Rep BLE ${enabled ? 'Auto-Pause (<10 ms)' : 'Continuous 20 Hz (<15 ms)'}`
    );
  }, []);

  const setTLeadSec = useCallback((val: number) => {
    const clamped = Math.round(Math.min(0.5, Math.max(0.3, val)) * 100) / 100;
    setTLeadSecState(clamped);
    configRef.current.tLeadSec = clamped;
    bleManagerRef.current?.updateSimConfig({ tLeadSec: clamped });
    const paramByte = Math.round(clamped * 100); // 30..50 -> 0.30..0.50 s
    void bleManagerRef.current?.sendCommand(
      0xa5,
      paramByte,
      configRef.current.repTarget,
      `0xA5 Set Eccentric T_lead=${clamped.toFixed(2)}s (${paramByte})`
    );
  }, []);

  const setSetTarget = useCallback((target: number) => {
    const clamped = Math.max(0, Math.min(12, Math.round(target)));
    setTargetRef.current = clamped;
    setSetTargetState(clamped);
  }, []);

  const setRestDurationSec = useCallback((sec: number) => {
    const clamped = Math.max(REST_MIN_SEC, Math.min(REST_MAX_SEC, Math.round(sec)));
    restDurationSecRef.current = clamped;
    setRestDurationSecState(clamped);
  }, []);

  const adjustRestTimer = useCallback(
    (deltaSec: number) => {
      const now = Date.now();
      const currentRemainingMs =
        restEndAtMsRef.current !== null ? Math.max(0, restEndAtMsRef.current - now) : 0;
      const nextRemainingMs = Math.max(
        0,
        Math.min(REST_MAX_SEC * 1000, currentRemainingMs + deltaSec * 1000)
      );

      if (nextRemainingMs <= 0) {
        stopRestInterval();
        restEndAtMsRef.current = null;
        setRestRemainingSec(0);
        setRestStatus('DONE');
        return;
      }

      restEndAtMsRef.current = now + nextRemainingMs;
      const remaining = Math.min(REST_MAX_SEC, Math.max(1, Math.ceil(nextRemainingMs / 1000)));
      const newTotal = Math.min(REST_MAX_SEC, Math.max(restTotalSecRef.current, remaining));
      restTotalSecRef.current = newTotal;
      setRestTotalSec(newTotal);
      setRestRemainingSec(remaining);
      setRestStatus('COUNTING');
      ensureRestTickRunning();
    },
    [ensureRestTickRunning, stopRestInterval]
  );

  const skipRestTimer = useCallback(() => {
    clearRestTimerInternal();
  }, [clearRestTimerInternal]);

  const setRepTarget = useCallback((target: number) => {
    const clamped = Math.max(0, Math.min(30, Math.round(target)));
    setRepTargetState(clamped);
    configRef.current.repTarget = clamped;
    bleManagerRef.current?.updateSimConfig({ repTarget: clamped });
  }, []);

  const updateExerciseName = useCallback((name: string) => {
    setExerciseName(name);
    configRef.current.exerciseName = name;
  }, []);

  const triggerGripTare = useCallback(() => {
    if (tareTimerRef.current !== null) window.clearInterval(tareTimerRef.current);
    setTareLocked(false);
    configRef.current.tareLocked = false;
    bleManagerRef.current?.updateSimConfig({ tareLocked: false });
    setTareCountdownSec(2.0);

    void bleManagerRef.current?.sendCommand(
      0xa1,
      1,
      configRef.current.repTarget,
      '0xA1 Trigger 2s Steady-Grip Tare'
    );

    let remaining = 2.0;
    tareTimerRef.current = window.setInterval(() => {
      remaining = Math.round((remaining - 0.2) * 10) / 10;
      if (remaining <= 0) {
        if (tareTimerRef.current !== null) window.clearInterval(tareTimerRef.current);
        tareTimerRef.current = null;
        setTareCountdownSec(null);
        setTareLocked(true);
        configRef.current.tareLocked = true;
        bleManagerRef.current?.updateSimConfig({ tareLocked: true });
      } else {
        setTareCountdownSec(remaining);
      }
    }, 200);
  }, []);

  const selectExercisePreset = useCallback(
    (presetId: string) => {
      const preset = findPresetById(presetId);
      if (!preset) return;

      setSelectedPresetId(preset.id);
      setExerciseName(preset.enName);
      configRef.current.exerciseName = preset.enName;

      completedSessionSetsRef.current = 0;
      setCompletedSessionSets(0);
      clearRestTimerInternal();

      setRepTargetState(preset.defaultReps);
      configRef.current.repTarget = preset.defaultReps;
      bleManagerRef.current?.updateSimConfig({ repTarget: preset.defaultReps });

      setPresetModeOverride(preset.mode);
      setPresetPdfOverrideActive(true);
      setPresetSelectedAtIso(new Date().toISOString());

      if (preset.mode === 'A') {
        setPulleyKState(preset.defaultPulleyK);
        configRef.current.pulleyK = preset.defaultPulleyK;
        bleManagerRef.current?.updateSimConfig({ pulleyK: preset.defaultPulleyK });

        if (configRef.current.simPreset === 'MODE_B') {
          const restored = lastModeASimPresetRef.current;
          setSimPresetState(restored);
          configRef.current.simPreset = restored;
          bleManagerRef.current?.updateSimConfig({ preset: restored });
          bleManagerRef.current?.resetSimCycle();
        }

        if (connectionStatus === 'BLE_LIVE' || connectionStatus === 'SIMULATOR') {
          void bleManagerRef.current?.sendCommand(
            0xa2,
            preset.defaultPulleyK,
            preset.defaultReps,
            `0xA2 Preset ${preset.enName} k=${preset.defaultPulleyK}`
          );
        }
      } else {
        if (configRef.current.simPreset !== 'MODE_B') {
          lastModeASimPresetRef.current = configRef.current.simPreset;
        }
        setSimPresetState('MODE_B');
        configRef.current.simPreset = 'MODE_B';
        bleManagerRef.current?.updateSimConfig({ preset: 'MODE_B' });
        bleManagerRef.current?.resetSimCycle();
      }
    },
    [clearRestTimerInternal, connectionStatus]
  );

  const setSimPreset = useCallback((preset: SimulatorPreset) => {
    setSimPresetState(preset);
    setPresetModeOverride(null);
    configRef.current.simPreset = preset;
    bleManagerRef.current?.updateSimConfig({ preset });
    bleManagerRef.current?.resetSimCycle();

    const currentPreset = findPresetByName(configRef.current.exerciseName);
    if (preset === 'MODE_B') {
      if (!currentPreset || currentPreset.mode !== 'B') {
        setSelectedPresetId('smith-bench-press');
        setExerciseName('Smith Bench Press');
        configRef.current.exerciseName = 'Smith Bench Press';
        setRepTargetState(10);
        configRef.current.repTarget = 10;
        bleManagerRef.current?.updateSimConfig({ repTarget: 10 });
      }
    } else {
      lastModeASimPresetRef.current = preset;
      if (!currentPreset || currentPreset.mode !== 'A') {
        setSelectedPresetId('lat-pulldown');
        setExerciseName('Lat Pulldown');
        configRef.current.exerciseName = 'Lat Pulldown';
        setRepTargetState(12);
        configRef.current.repTarget = 12;
        bleManagerRef.current?.updateSimConfig({ repTarget: 12 });
      }
    }
  }, []);

  const setLowBatterySim = useCallback((enabled: boolean) => {
    setLowBatterySimState(enabled);
    bleManagerRef.current?.updateSimConfig({ lowBatterySim: enabled });
  }, []);

  const startTrainingSet = useCallback(() => {
    clearRestTimerInternal();
    if (setTargetRef.current > 0 && completedSessionSetsRef.current >= setTargetRef.current) {
      completedSessionSetsRef.current = 0;
      setCompletedSessionSets(0);
    }

    engineRef.current = createInitialEngine();
    engineRef.current.setActive = true;
    engineRef.current.setStartMs = Date.now();
    engineRef.current.lastFrameMs = Date.now();

    setJustCompletedSetId(null);
    setHudSnapshot({
      setActive: true,
      isPaused: false,
      repsCompleted: 0,
      tutSec: 0,
      currentPhase: 'IDLE',
      lastEccentricDurationSec: 2.8,
      releaseHoldProgress: 0,
      stallCueActive: false,
    });

    if (connectionStatus === 'DISCONNECTED') {
      bleManagerRef.current?.resetSimCycle();
      bleManagerRef.current?.startSimulator();
    } else if (connectionStatus === 'SIMULATOR') {
      bleManagerRef.current?.resetSimCycle();
    }
  }, [clearRestTimerInternal, connectionStatus]);

  const startDemoWorkout = useCallback(() => {
    clearRestTimerInternal();
    if (setTargetRef.current > 0 && completedSessionSetsRef.current >= setTargetRef.current) {
      completedSessionSetsRef.current = 0;
      setCompletedSessionSets(0);
    }

    bleManagerRef.current?.resetSimCycle();
    bleManagerRef.current?.startSimulator();
    engineRef.current = createInitialEngine();
    engineRef.current.setActive = true;
    engineRef.current.setStartMs = Date.now();
    engineRef.current.lastFrameMs = Date.now();
    setJustCompletedSetId(null);
    setHudSnapshot({
      setActive: true,
      isPaused: false,
      repsCompleted: 0,
      tutSec: 0,
      currentPhase: 'IDLE',
      lastEccentricDurationSec: 2.8,
      releaseHoldProgress: 0,
      stallCueActive: false,
    });
  }, [clearRestTimerInternal]);

  const pauseResumeSet = useCallback(() => {
    const eng = engineRef.current;
    eng.isPaused = !eng.isPaused;
    eng.lastFrameMs = Date.now();
    setHudSnapshot((prev) => ({ ...prev, isPaused: eng.isPaused }));
  }, []);

  const endSetAndAnalyze = useCallback(() => {
    commitActiveSetToHistory(latestFrame?.mode, latestFrame?.setId);
  }, [commitActiveSetToHistory, latestFrame]);

  const dismissSetSummary = useCallback(() => {
    setJustCompletedSetId(null);
  }, []);

  const triggerSimBleDropAndSync = useCallback(() => {
    bleManagerRef.current?.triggerSimulatedBleDropAndFlashSync();
  }, []);

  const skipToFatiguePhase = useCallback(() => {
    bleManagerRef.current?.skipToFatiguePhase();
  }, []);

  const injectCorruptPacket = useCallback(() => {
    bleManagerRef.current?.injectCorruptPacket();
  }, []);

  const resetDemoHistory = useCallback(() => {
    const seeded = createSeededHistory();
    syncedReplayKeysRef.current.clear();
    setPresetPdfOverrideActive(false);
    setWorkoutHistory(seeded);
    setSelectedSetId(seeded[0].id);
  }, []);

  const clearCachedHistory = useCallback(() => {
    syncedReplayKeysRef.current.clear();
    workoutHistoryRef.current = [];
    setWorkoutHistory([]);
    setSelectedSetId('');
    setJustCompletedSetId(null);
    setPresetPdfOverrideActive(false);
    setBufferedFlashCount(0);
    bleManagerRef.current?.clearFlashCacheBuffer();
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, '[]');
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, []);

  const recordBackupTimestamp = useCallback(() => {
    const nowIso = new Date().toISOString();
    setLastBackupIso(nowIso);
    try {
      localStorage.setItem(LAST_BACKUP_STORAGE_KEY, nowIso);
    } catch {
      // Ignore storage quota errors cleanly
    }
    return nowIso;
  }, []);

  const importWorkoutHistory = useCallback(
    (incomingSets: SetSummary[]): { added: number; skipped: number; total: number } => {
      const current = workoutHistoryRef.current;
      const existingIds = new Set(current.map((s) => s.id));
      const addedSets: SetSummary[] = [];
      let skipped = 0;

      for (const item of incomingSets) {
        if (existingIds.has(item.id)) {
          skipped += 1;
        } else {
          existingIds.add(item.id);
          addedSets.push(item);
        }
      }

      if (addedSets.length === 0) {
        return { added: 0, skipped, total: current.length };
      }

      const merged = [...addedSets, ...current].sort((a, b) => {
        const ta = Date.parse(a.dateIso);
        const tb = Date.parse(b.dateIso);
        if (Number.isNaN(ta) && Number.isNaN(tb)) return 0;
        if (Number.isNaN(ta)) return 1;
        if (Number.isNaN(tb)) return -1;
        return tb - ta;
      });

      workoutHistoryRef.current = merged;
      setWorkoutHistory(merged);
      setPresetPdfOverrideActive(false);
      setSelectedSetId(addedSets[0].id);

      return { added: addedSets.length, skipped, total: merged.length };
    },
    []
  );

  return {
    bleSupport,
    language,
    setLanguage,
    toggleLanguage,
    viewMode,
    setViewMode,
    drawerOpen,
    setDrawerOpen,
    justCompletedSetId,
    connectionStatus,
    statusMessage,
    deviceName,
    reconnectSecondsLeft,
    bufferedFlashCount,
    latestFrame,
    activeMode,
    packetStats,
    lastCrcErrorHex,
    commandLogs,
    pulleyK,
    bleAutoPause,
    tLeadSec,
    setTarget,
    completedSessionSets,
    restDurationSec,
    restStatus,
    restRemainingSec,
    restTotalSec,
    repTarget,
    exerciseName,
    selectedPreset,
    primaryZone: selectedPreset.primaryZone,
    tareLocked,
    tareCountdownSec,
    simPreset,
    lowBatterySim,
    workoutHistory,
    lastBackupIso,
    selectedSet,
    setSelectedSetId: selectHistorySetId,
    hudSnapshot,
    actions: {
      connectBle,
      startSimulator,
      stopSimulator,
      disconnect,
      setPulleyRatio,
      setBleAutoPause,
      setTLeadSec,
      setSetTarget,
      setRestDurationSec,
      adjustRestTimer,
      skipRestTimer,
      setRepTarget,
      updateExerciseName,
      selectExercisePreset,
      triggerGripTare,
      setSimPreset,
      setLowBatterySim,
      startTrainingSet,
      startDemoWorkout,
      pauseResumeSet,
      endSetAndAnalyze,
      dismissSetSummary,
      triggerSimBleDropAndSync,
      skipToFatiguePhase,
      injectCorruptPacket,
      resetDemoHistory,
      clearCachedHistory,
      recordBackupTimestamp,
      importWorkoutHistory,
    },
  };
}

export type WorkoutStore = ReturnType<typeof useWorkoutStore>;
