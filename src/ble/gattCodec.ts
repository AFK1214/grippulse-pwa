import type {
  ControlMagicCmd,
  MockPacketParams,
  TelemetryFrame,
} from '../types/telemetry';

export const GRIPPULSE_UUIDS = {
  SERVICE: '4fafc201-1fb5-459e-8fcc-c5c9c331914b',
  TELEMETRY_NOTIFY: 'beb5483e-36e1-4688-b7f5-ea07361b26a8', // 16 Bytes (Host -> PWA)
  CONTROL_WRITE: '1c95d5e3-d8f7-413a-bf3d-7a2e5d7be87e',    // 6 Bytes  (PWA -> Host)
} as const;

export const BIOMECHANICS = {
  ASI_THRESHOLD_PCT: 15.0,
  FORCE_DEADBAND_N: 5.0,
  END_OF_SET_FORCE_N: 2.0,
  END_OF_SET_HOLD_MS: 3000,
  BRAKE_VEL_THRESHOLD_MS: -0.25,
  BRAKE_MIN_HEIGHT_MM: 60,
  LOW_BAT_THRESHOLD_PCT: 15,
} as const;

/**
 * CRC-8/MAXIM (polynomial 0x31, reflected 0x8C, initial 0x00).
 */
export function computeCrc8(bytes: Uint8Array): number {
  let crc = 0x00;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 0x01) !== 0 ? (crc >>> 1) ^ 0x8c : crc >>> 1;
    }
  }
  return crc & 0xff;
}

export function toHexString(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');
}

/**
 * Decode 16-Byte Little-Endian telemetry notify frame.
 * Returns null if payload is shorter than 16 bytes.
 */
export function parse16ByteTelemetry(
  dv: DataView,
  timestampMs: number = Date.now()
): TelemetryFrame | null {
  if (dv.byteLength < 16) return null;

  const bytes = new Uint8Array(dv.buffer, dv.byteOffset, 16);
  const expectedCrc = computeCrc8(bytes.subarray(0, 15));
  const actualCrc = dv.getUint8(15);

  const flags = dv.getUint8(1);
  const batGloves = dv.getUint8(13);
  const cacheMeta = dv.getUint8(14);

  const mode = (flags & 0x01) === 0 ? 'A' : 'B';

  return {
    seq: dv.getUint8(0),
    mode,
    pulleyK: (flags & 0x02) === 0 ? 1 : 2,
    tareLocked: Boolean(flags & 0x04),
    hapticLeft: Boolean(flags & 0x08),
    hapticRight: Boolean(flags & 0x10),
    brakeCue: mode === 'A' ? Boolean(flags & 0x20) : false,
    lowBattery: Boolean(flags & 0x40),
    isCachedReplay: Boolean(flags & 0x80),
    forceLeftN: dv.getUint16(2, true) / 10,
    forceRightN: dv.getUint16(4, true) / 10,
    asiPct: dv.getInt16(6, true) / 10,
    heightMm: mode === 'A' ? dv.getUint16(8, true) : 0,
    velStackMms: mode === 'A' ? dv.getInt16(10, true) : 0,
    batHostPct: dv.getUint8(12),
    batLeftPct: Math.min(100, ((batGloves >> 4) & 0x0f) * 7),
    batRightPct: Math.min(100, (batGloves & 0x0f) * 7),
    setId: (cacheMeta >> 4) & 0x0f,
    cachedSets: Math.min(10, cacheMeta & 0x0f),
    crcValid: expectedCrc === actualCrc,
    rawHex: toHexString(bytes),
    timestampMs,
  };
}

/**
 * Encode 6-Byte Little-Endian configuration write frame (PWA -> Host).
 * Magic commands:
 *   0xA1 = Trigger 2s Grip-Tare
 *   0xA2 = Set Pulley Ratio k (param1 = 1 or 2)
 *   0xA3 = Set Mid-Rep BLE Auto-Pause (param1 = 0 continuous, 1 auto-pause)
 *   0xA4 = ACK/Erase Flash set_id (param1 = 0..15)
 *   0xA5 = Set Eccentric T_lead in 10 ms steps (param1 = 30..50 -> 0.30..0.50 s)
 */
export function encode6ByteCommand(
  magicCmd: ControlMagicCmd,
  param1: number,
  repTarget = 0
): Uint8Array<ArrayBuffer> {
  const buf = new Uint8Array(new ArrayBuffer(6));
  const dv = new DataView(buf.buffer);
  dv.setUint8(0, magicCmd);
  dv.setUint8(1, param1 & 0xff);
  dv.setUint16(2, repTarget & 0xffff, true);
  dv.setUint8(4, 0x00);
  dv.setUint8(5, computeCrc8(buf.subarray(0, 5)));
  return buf;
}

/**
 * Build synthetic 16-Byte binary telemetry packet for pre-hardware 20 Hz simulation.
 */
export function buildMockPacket(params: MockPacketParams): DataView {
  const {
    seq,
    preset,
    repIndex,
    phaseInRep,
    pulleyK,
    tareLocked,
    tLeadSec,
    lowBatterySim,
    setId,
    cachedSets,
    isCachedReplay,
    forceRelease = false,
    corruptCrc = false,
  } = params;

  const buf = new Uint8Array(new ArrayBuffer(16));
  const dv = new DataView(buf.buffer);

  const p = Math.max(0, Math.min(0.9999, phaseInRep));
  let forceL = 0;
  let forceR = 0;
  let heightMm = 0;
  let velMms = 0;
  let brakeCue = false;

  if (!forceRelease) {
    if (preset === 'MODE_B') {
      // Pinless Smith Machine / Barbell: force waveform only (h = 0, v = 0)
      const liftWave = Math.sin(Math.min(1, p / 0.85) * Math.PI);
      const activeLift = p < 0.85 ? liftWave : 0;
      const fatigueShift = repIndex >= 6 ? Math.min(1, (repIndex - 5) / 6) * 18 : 0;
      forceL = 32 + activeLift * (112 - fatigueShift * 0.55);
      forceR = 34 + activeLift * (116 + fatigueShift * 0.65);
      heightMm = 0;
      velMms = 0;
      brakeCue = false;
    } else if (preset === 'ECCENTRIC_DROP') {
      // Concentric 0 -> 0.34, brief peak hold 0.34 -> 0.42, fatigued fast drop 0.42 -> 0.82
      if (p < 0.34) {
        const u = p / 0.34;
        const smooth = 0.5 - 0.5 * Math.cos(u * Math.PI);
        heightMm = Math.round(20 + smooth * 460);
        velMms = Math.round(Math.sin(u * Math.PI) * 320 + 60);
        forceL = 65 + Math.sin(u * Math.PI) * 72;
        forceR = 68 + Math.sin(u * Math.PI) * 75;
      } else if (p < 0.42) {
        heightMm = 480;
        velMms = 0;
        forceL = 112;
        forceR = 116;
      } else if (p < 0.82) {
        const u = (p - 0.42) / 0.40;
        // Rapid fatigued drop peaking around -0.54 m/s (-540 mm/s)
        const dropCurve = Math.pow(u, 1.15);
        heightMm = Math.max(15, Math.round(480 * (1 - dropCurve)));
        velMms = Math.round(-260 - Math.sin(u * Math.PI) * 280); // reaches -540 mm/s
        forceL = Math.max(38, 108 - u * 44);
        forceR = Math.max(40, 112 - u * 45);
        const absVelMs = Math.abs(velMms) / 1000;
        const triggerHeight = Math.max(
          BIOMECHANICS.BRAKE_MIN_HEIGHT_MM,
          absVelMs * tLeadSec * 1000
        );
        if (velMms < -250 && heightMm < triggerHeight) {
          brakeCue = true;
        }
      } else {
        heightMm = 18;
        velMms = 0;
        forceL = 24;
        forceR = 25;
      }
    } else {
      // BALANCED or ASYM_RIGHT: controlled 1.0 s concentric + 2.8 s eccentric (~3.8 s rep)
      if (p < 0.27) {
        const u = p / 0.27;
        const smooth = 0.5 - 0.5 * Math.cos(u * Math.PI);
        heightMm = Math.round(18 + smooth * 442);
        velMms = Math.round(Math.sin(u * Math.PI) * 380 + 45);
        forceL = 68 + Math.sin(u * Math.PI) * 64;
        forceR = 71 + Math.sin(u * Math.PI) * 66;
      } else if (p < 0.33) {
        heightMm = 460;
        velMms = 0;
        forceL = 118;
        forceR = 122;
      } else if (p < 0.92) {
        const u = (p - 0.33) / 0.59;
        heightMm = Math.max(18, Math.round(460 * (1 - u)));
        velMms = Math.round(-165 - Math.sin(u * Math.PI) * 55); // steady -0.17 to -0.22 m/s
        forceL = 104 + Math.sin(u * Math.PI) * 16;
        forceR = 108 + Math.sin(u * Math.PI) * 17;
      } else {
        heightMm = 18;
        velMms = 0;
        forceL = 22;
        forceR = 23;
      }

      if (preset === 'ASYM_RIGHT' && repIndex >= 6 && p < 0.92) {
        // Reps 7..12 ramp ASI progressively up to +19.7%
        const ramp = Math.min(1, (repIndex - 5) / 6);
        const total = forceL + forceR;
        const targetAsi = 0.085 + ramp * 0.112; // 8.5% -> 19.7%
        const rVal = total / (2 - targetAsi);
        const lVal = rVal * (1 - targetAsi);
        forceL = lVal;
        forceR = rVal;
      }
    }
  }

  const maxF = Math.max(forceL, forceR);
  const asiPct =
    maxF >= BIOMECHANICS.FORCE_DEADBAND_N ? ((forceR - forceL) / maxF) * 100 : 0;
  const hapticLeft =
    maxF >= BIOMECHANICS.FORCE_DEADBAND_N && asiPct > BIOMECHANICS.ASI_THRESHOLD_PCT;
  const hapticRight =
    maxF >= BIOMECHANICS.FORCE_DEADBAND_N && asiPct < -BIOMECHANICS.ASI_THRESHOLD_PCT;

  let flags = 0;
  if (preset === 'MODE_B') flags |= 0x01;
  if (pulleyK === 2) flags |= 0x02;
  if (tareLocked) flags |= 0x04;
  if (hapticLeft) flags |= 0x08;
  if (hapticRight) flags |= 0x10;
  if (brakeCue && preset !== 'MODE_B') flags |= 0x20;
  if (lowBatterySim) flags |= 0x40;
  if (isCachedReplay) flags |= 0x80;

  const clampedForceL = Math.max(0, Math.min(2000, Math.round(forceL * 10)));
  const clampedForceR = Math.max(0, Math.min(2000, Math.round(forceR * 10)));
  const clampedAsi = Math.max(-1000, Math.min(1000, Math.round(asiPct * 10)));

  dv.setUint8(0, seq & 0xff);
  dv.setUint8(1, flags);
  dv.setUint16(2, clampedForceL, true);
  dv.setUint16(4, clampedForceR, true);
  dv.setInt16(6, clampedAsi, true);
  dv.setUint16(8, preset === 'MODE_B' ? 0 : Math.max(0, Math.min(1500, heightMm)), true);
  dv.setInt16(10, preset === 'MODE_B' ? 0 : Math.max(-3000, Math.min(3000, velMms)), true);
  dv.setUint8(12, preset === 'MODE_B' ? 255 : 92);

  // Left glove 84% (nibble 12), Right glove 77% (nibble 11) or 14% (nibble 2) when low-bat sim active
  const leftNibble = 12;
  const rightNibble = lowBatterySim ? 2 : 11;
  dv.setUint8(13, ((leftNibble & 0x0f) << 4) | (rightNibble & 0x0f));
  dv.setUint8(14, ((setId & 0x0f) << 4) | (Math.min(10, cachedSets) & 0x0f));

  const crc = computeCrc8(buf.subarray(0, 15));
  dv.setUint8(15, corruptCrc ? crc ^ 0xff : crc);

  return dv;
}
