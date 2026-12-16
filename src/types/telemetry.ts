// Minimal Web Bluetooth API types for strict TypeScript without @types/web-bluetooth
export interface WebBleCharacteristic extends EventTarget {
  value?: DataView;
  startNotifications(): Promise<WebBleCharacteristic>;
  writeValueWithoutResponse(value: BufferSource): Promise<void>;
}

export interface WebBleService {
  getCharacteristic(uuid: string): Promise<WebBleCharacteristic>;
}

export interface WebBleServer {
  connected: boolean;
  connect(): Promise<WebBleServer>;
  disconnect(): void;
  getPrimaryService(uuid: string): Promise<WebBleService>;
}

export interface WebBleDevice extends EventTarget {
  id?: string;
  name?: string;
  gatt?: WebBleServer;
}

export interface NavigatorWithBle extends Navigator {
  bluetooth?: {
    requestDevice(options: { filters: Array<{ services: string[] }> }): Promise<WebBleDevice>;
  };
}

export type HardwareMode = 'A' | 'B';
export type PulleyRatio = 1 | 2;
export type ControlMagicCmd = 0xa1 | 0xa2 | 0xa3 | 0xa4 | 0xa5;
export type ConnectionStatus =
  | 'DISCONNECTED'
  | 'CONNECTING'
  | 'BLE_LIVE'
  | 'SIMULATOR'
  | 'OFFLINE_FAILSAFE';

export type SimulatorPreset = 'BALANCED' | 'ASYM_RIGHT' | 'ECCENTRIC_DROP' | 'MODE_B';
export type ViewMode = 'simple' | 'detailed';
export type Language = 'en' | 'zh-Hant';
export type ScreenId = 'pairing' | 'hud' | 'diagnostics' | 'trends';
export type SyncSource = 'LIVE' | 'FLASH_SYNC';
export type RepPhase = 'IDLE' | 'CONCENTRIC' | 'ECCENTRIC';

export interface TelemetryFrame {
  seq: number;
  mode: HardwareMode;
  pulleyK: PulleyRatio;
  tareLocked: boolean;
  hapticLeft: boolean;
  hapticRight: boolean;
  brakeCue: boolean;
  lowBattery: boolean;
  isCachedReplay: boolean;
  forceLeftN: number;
  forceRightN: number;
  asiPct: number;
  heightMm: number;
  velStackMms: number;
  batHostPct: number;
  batLeftPct: number;
  batRightPct: number;
  setId: number;
  cachedSets: number;
  crcValid: boolean;
  rawHex: string;
  timestampMs: number;
}

export interface ControlCommand {
  magicCmd: ControlMagicCmd;
  param1: number;
  repTarget: number;
  label: string;
}

export interface ControlCommandLog {
  id: string;
  timestamp: string;
  label: string;
  magicHex: string;
  rawHex: string;
}

export interface RepMetric {
  repNumber: number;
  avgLeftN: number;
  avgRightN: number;
  peakLeftN: number;
  peakRightN: number;
  avgAsiPct: number;
  peakAsiPct: number;
  exceededAsi: boolean;
  eccentricDurationSec: number;
  minVelStackMs: number;
  brakeCueTriggered: boolean;
  peakPrelIndex: number;
  tutSec: number;
}

export interface SetSummary {
  id: string;
  setNumber: number;
  setId: number;
  dateIso: string;
  displayDate: string;
  exerciseName: string;
  mode: HardwareMode;
  pulleyK: PulleyRatio;
  tLeadSec: number;
  repTarget: number;
  repsCompleted: number;
  executionScorePct: number;
  tutSec: number;
  avgAsiPct: number;
  peakPrelIndex: number;
  brakeCueCount: number;
  brakeCueReps: number[];
  asiAlertReps: number[];
  peakLeftN: number;
  peakRightN: number;
  syncSource: SyncSource;
  ackedVia0xA4: boolean;
  reps: RepMetric[];
}

export interface BleSupportInfo {
  isSupported: boolean;
  isIos: boolean;
  browserHint: string;
}

export interface PacketStats {
  rxCount: number;
  droppedCount: number;
  crcErrorCount: number;
  lastSeq: number | null;
  hzEstimate: number;
}

export interface MockPacketParams {
  seq: number;
  preset: SimulatorPreset;
  repIndex: number;
  phaseInRep: number;
  pulleyK: PulleyRatio;
  tareLocked: boolean;
  tLeadSec: number;
  lowBatterySim: boolean;
  setId: number;
  cachedSets: number;
  isCachedReplay: boolean;
  forceRelease?: boolean;
  corruptCrc?: boolean;
}
