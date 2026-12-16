import type { HardwareMode, PulleyRatio } from '../types/telemetry';

export type ForceZone = 'A' | 'B';

export type ExerciseId =
  | 'lat_pulldown'
  | 'seated_row'
  | 'straight_arm_pulldown'
  | 'tricep_pushdown'
  | 'chest_press_machine'
  | 'shoulder_press_machine'
  | 'cable_curl_face_pull'
  | 'smith_bench_press'
  | 'smith_overhead_press'
  | 'barbell_bench_press'
  | 'barbell_smith_row'
  | 'pull_ups'
  | 'barbell_deadlift';

const PRESET_TO_VECTOR_ID: Record<string, ExerciseId> = {
  'lat-pulldown': 'lat_pulldown',
  'seated-cable-row': 'seated_row',
  'straight-arm-pulldown': 'straight_arm_pulldown',
  'tricep-pushdown': 'tricep_pushdown',
  'chest-press-machine': 'chest_press_machine',
  'shoulder-press-machine': 'shoulder_press_machine',
  'cable-curl-face-pull': 'cable_curl_face_pull',
  'smith-bench-press': 'smith_bench_press',
  'smith-overhead-press': 'smith_overhead_press',
  'barbell-bench-press': 'barbell_bench_press',
  'barbell-smith-row': 'barbell_smith_row',
  'pull-ups': 'pull_ups',
  'barbell-deadlift': 'barbell_deadlift',
};

export function toVectorExerciseId(presetId: string): ExerciseId {
  return PRESET_TO_VECTOR_ID[presetId] ?? 'lat_pulldown';
}

export interface ExercisePreset {
  id: string;
  mode: HardwareMode;
  enName: string;
  zhName: string;
  defaultPulleyK: PulleyRatio;
  primaryZone: ForceZone;
  defaultReps: number;
}

export const EXERCISE_PRESETS: readonly ExercisePreset[] = [
  // Mode A Presets (7 pin-loaded cable machine exercises)
  {
    id: 'lat-pulldown',
    mode: 'A',
    enName: 'Lat Pulldown',
    zhName: '高位下拉',
    defaultPulleyK: 1,
    primaryZone: 'A',
    defaultReps: 12,
  },
  {
    id: 'seated-cable-row',
    mode: 'A',
    enName: 'Seated Cable Row',
    zhName: '坐姿划船',
    defaultPulleyK: 1,
    primaryZone: 'A',
    defaultReps: 12,
  },
  {
    id: 'straight-arm-pulldown',
    mode: 'A',
    enName: 'Straight-Arm Pulldown',
    zhName: '直臂下壓',
    defaultPulleyK: 2,
    primaryZone: 'A',
    defaultReps: 12,
  },
  {
    id: 'tricep-pushdown',
    mode: 'A',
    enName: 'Tricep Pushdown',
    zhName: '三頭肌繩索下壓',
    defaultPulleyK: 2,
    primaryZone: 'B',
    defaultReps: 12,
  },
  {
    id: 'chest-press-machine',
    mode: 'A',
    enName: 'Chest Press Machine',
    zhName: '插銷式坐姿推胸機',
    defaultPulleyK: 1,
    primaryZone: 'B',
    defaultReps: 12,
  },
  {
    id: 'shoulder-press-machine',
    mode: 'A',
    enName: 'Shoulder Press Machine',
    zhName: '插銷式坐姿推肩機',
    defaultPulleyK: 1,
    primaryZone: 'B',
    defaultReps: 12,
  },
  {
    id: 'cable-curl-face-pull',
    mode: 'A',
    enName: 'Cable Curl / Face Pull',
    zhName: '龍門架雙手彎舉 / 面拉',
    defaultPulleyK: 2,
    primaryZone: 'A',
    defaultReps: 12,
  },

  // Mode B Presets (6 pinless Smith machine & free-weight exercises)
  {
    id: 'smith-bench-press',
    mode: 'B',
    enName: 'Smith Bench Press',
    zhName: '史密斯機臥推',
    defaultPulleyK: 1,
    primaryZone: 'B',
    defaultReps: 10,
  },
  {
    id: 'smith-overhead-press',
    mode: 'B',
    enName: 'Smith Overhead Press',
    zhName: '史密斯機肩推',
    defaultPulleyK: 1,
    primaryZone: 'B',
    defaultReps: 10,
  },
  {
    id: 'barbell-bench-press',
    mode: 'B',
    enName: 'Barbell Bench Press',
    zhName: '槓鈴臥推',
    defaultPulleyK: 1,
    primaryZone: 'B',
    defaultReps: 10,
  },
  {
    id: 'barbell-smith-row',
    mode: 'B',
    enName: 'Barbell / Smith Row',
    zhName: '槓鈴 / 史密斯划船',
    defaultPulleyK: 1,
    primaryZone: 'A',
    defaultReps: 10,
  },
  {
    id: 'pull-ups',
    mode: 'B',
    enName: 'Pull-ups',
    zhName: '引體上升',
    defaultPulleyK: 1,
    primaryZone: 'A',
    defaultReps: 8,
  },
  {
    id: 'barbell-deadlift',
    mode: 'B',
    enName: 'Barbell Deadlift',
    zhName: '槓鈴硬舉',
    defaultPulleyK: 1,
    primaryZone: 'A',
    defaultReps: 8,
  },
];

export const MODE_A_PRESETS: readonly ExercisePreset[] = EXERCISE_PRESETS.filter(
  (p) => p.mode === 'A'
);

export const MODE_B_PRESETS: readonly ExercisePreset[] = EXERCISE_PRESETS.filter(
  (p) => p.mode === 'B'
);

export function findPresetById(id: string): ExercisePreset | undefined {
  return EXERCISE_PRESETS.find((p) => p.id === id);
}

export function findPresetByName(name: string): ExercisePreset | undefined {
  const normalized = name.trim().toLowerCase();
  return EXERCISE_PRESETS.find(
    (p) =>
      p.enName.toLowerCase() === normalized || p.zhName.toLowerCase() === normalized
  );
}
