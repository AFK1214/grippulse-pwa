import type {
  BleSupportInfo,
  ConnectionStatus,
  ControlCommandLog,
  ControlMagicCmd,
  NavigatorWithBle,
  PulleyRatio,
  SimulatorPreset,
  TelemetryFrame,
  WebBleCharacteristic,
  WebBleDevice,
} from '../types/telemetry';
import {
  buildMockPacket,
  encode6ByteCommand,
  GRIPPULSE_UUIDS,
  parse16ByteTelemetry,
  toHexString,
} from './gattCodec';

export function detectBleSupport(): BleSupportInfo {
  if (typeof navigator === 'undefined') {
    return {
      isSupported: false,
      isIos: false,
      browserHint: 'Web Bluetooth API is unavailable in this environment.',
    };
  }

  const navBle = navigator as NavigatorWithBle;
  const isIos =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isSupported = 'bluetooth' in navigator && Boolean(navBle.bluetooth);

  if (isSupported) {
    return {
      isSupported: true,
      isIos,
      browserHint: 'Web Bluetooth API ready (BLE 5.0 GATT).',
    };
  }

  if (isIos) {
    return {
      isSupported: false,
      isIos: true,
      browserHint:
        'iOS Safari lacks navigator.bluetooth. Open this PWA in "Bluefy – Web BLE Browser" on iOS, or launch the 20 Hz Demo Simulator.',
    };
  }

  return {
    isSupported: false,
    isIos: false,
    browserHint:
      'Web Bluetooth is unavailable in this browser. Use Android/Desktop Chrome or Edge, or launch the 20 Hz Demo Simulator.',
  };
}

export interface BleManagerCallbacks {
  onFrame: (frame: TelemetryFrame) => void;
  onCrcError: (rawHex: string) => void;
  onConnectionChange: (status: ConnectionStatus, message: string, deviceName?: string) => void;
  onCommandSent: (log: ControlCommandLog) => void;
  onReconnectTick: (secondsLeft: number) => void;
  onFlashCountChange: (count: number) => void;
}

export interface SimRuntimeConfig {
  preset: SimulatorPreset;
  pulleyK: PulleyRatio;
  tareLocked: boolean;
  tLeadSec: number;
  repTarget: number;
  lowBatterySim: boolean;
}

export class GripPulseBleManager {
  private callbacks: BleManagerCallbacks;
  private status: ConnectionStatus = 'DISCONNECTED';
  private device: WebBleDevice | null = null;
  private notifyChar: WebBleCharacteristic | null = null;
  private writeChar: WebBleCharacteristic | null = null;
  private isListening = false;

  private reconnectIntervalId: number | null = null;
  private reconnectCountdownId: number | null = null;
  private simIntervalId: number | null = null;
  private simDropTimeoutIds: number[] = [];

  private simConfig: SimRuntimeConfig = {
    preset: 'ASYM_RIGHT',
    pulleyK: 1,
    tareLocked: true,
    tLeadSec: 0.4,
    repTarget: 12,
    lowBatterySim: false,
  };

  private simSeq = 0;
  private simTickInRep = 0;
  private simRepIndex = 0;
  private simSetId = 4;
  private simCachedSets = 0;
  private simReleaseTicks = 0;
  private injectCorruptNext = false;

  private readonly boundCharacteristicListener = (event: Event) => {
    const target = event.target as WebBleCharacteristic | null;
    if (!target?.value) return;
    this.handleIncomingDataView(target.value);
  };

  private readonly boundDisconnectedListener = () => {
    this.isListening = false;
    this.writeChar = null;
    this.notifyChar = null;
    this.startReconnectWatchdog();
  };

  constructor(callbacks: BleManagerCallbacks) {
    this.callbacks = callbacks;
  }

  public getStatus(): ConnectionStatus {
    return this.status;
  }

  public updateSimConfig(partial: Partial<SimRuntimeConfig>): void {
    this.simConfig = { ...this.simConfig, ...partial };
  }

  public resetSimCycle(): void {
    this.simTickInRep = 0;
    this.simRepIndex = 0;
    this.simReleaseTicks = 0;
  }

  public skipToFatiguePhase(): void {
    this.simRepIndex = 6; // Jump straight to Rep 7 where ASYM_RIGHT ramps past 15%
    this.simTickInRep = 0;
    this.simReleaseTicks = 0;
  }

  public injectCorruptPacket(): void {
    this.injectCorruptNext = true;
    if (this.status !== 'SIMULATOR') {
      const dv = buildMockPacket({
        seq: this.simSeq,
        preset: this.simConfig.preset,
        repIndex: this.simRepIndex,
        phaseInRep: 0.25,
        pulleyK: this.simConfig.pulleyK,
        tareLocked: this.simConfig.tareLocked,
        tLeadSec: this.simConfig.tLeadSec,
        lowBatterySim: this.simConfig.lowBatterySim,
        setId: this.simSetId,
        cachedSets: this.simCachedSets,
        isCachedReplay: false,
        corruptCrc: true,
      });
      this.injectCorruptNext = false;
      this.handleIncomingDataView(dv);
    }
  }

  private setStatus(next: ConnectionStatus, msg: string, deviceName?: string): void {
    this.status = next;
    this.callbacks.onConnectionChange(next, msg, deviceName);
  }

  private handleIncomingDataView(dv: DataView): void {
    const parsed = parse16ByteTelemetry(dv, Date.now());
    if (!parsed) {
      this.callbacks.onCrcError('INVALID_LENGTH (<16B)');
      return;
    }
    if (!parsed.crcValid) {
      this.callbacks.onCrcError(parsed.rawHex);
      return;
    }
    this.callbacks.onFrame(parsed);
  }

  public async connectBle(): Promise<void> {
    const navBle = typeof navigator !== 'undefined' ? (navigator as NavigatorWithBle) : undefined;
    if (!navBle?.bluetooth) {
      this.setStatus('DISCONNECTED', 'Web Bluetooth API is not available in this browser.');
      return;
    }

    this.stopAllTimers();

    try {
      this.setStatus('CONNECTING', 'Scanning for GripPulse GATT Service...');
      const device = await navBle.bluetooth.requestDevice({
        filters: [{ services: [GRIPPULSE_UUIDS.SERVICE] }],
      });

      if (this.device && this.device !== device) {
        this.device.removeEventListener('gattserverdisconnected', this.boundDisconnectedListener);
      }

      this.device = device;
      device.addEventListener('gattserverdisconnected', this.boundDisconnectedListener);

      await this.connectGattServer(device);
    } catch (err) {
      this.setStatus(
        'DISCONNECTED',
        `BLE pairing cancelled or failed: ${(err as Error).message}`
      );
    }
  }

  private async connectGattServer(device: WebBleDevice): Promise<void> {
    if (!device.gatt) {
      throw new Error('Selected BLE device has no GATT server');
    }

    const server = await device.gatt.connect();
    const service = await server.getPrimaryService(GRIPPULSE_UUIDS.SERVICE);
    const notifyChar = await service.getCharacteristic(GRIPPULSE_UUIDS.TELEMETRY_NOTIFY);
    const writeChar = await service.getCharacteristic(GRIPPULSE_UUIDS.CONTROL_WRITE);

    if (this.notifyChar && this.isListening) {
      this.notifyChar.removeEventListener(
        'characteristicvaluechanged',
        this.boundCharacteristicListener
      );
      this.isListening = false;
    }

    this.notifyChar = notifyChar;
    this.writeChar = writeChar;

    await notifyChar.startNotifications();
    notifyChar.addEventListener('characteristicvaluechanged', this.boundCharacteristicListener);
    this.isListening = true;

    this.clearReconnectTimers();
    this.setStatus(
      'BLE_LIVE',
      `Connected to ${device.name || 'GripPulse Host'} (20 Hz GATT Notify)`,
      device.name || 'GripPulse Host'
    );
  }

  private startReconnectWatchdog(): void {
    this.clearReconnectTimers();
    this.setStatus(
      'OFFLINE_FAILSAFE',
      'BLE Lost — Local 50 Hz ESP-NOW haptics active; retrying every 3 s...'
    );

    let countdown = 3;
    this.callbacks.onReconnectTick(countdown);

    this.reconnectCountdownId = window.setInterval(() => {
      countdown = countdown <= 1 ? 3 : countdown - 1;
      this.callbacks.onReconnectTick(countdown);
    }, 1000);

    this.reconnectIntervalId = window.setInterval(() => {
      void this.tryReconnectOnce();
    }, 3000);
  }

  private async tryReconnectOnce(): Promise<void> {
    if (!this.device?.gatt) return;
    if (this.device.gatt.connected) {
      this.clearReconnectTimers();
      return;
    }
    try {
      await this.connectGattServer(this.device);
    } catch {
      // Non-blocking retry on next 3 s tick
    }
  }

  public startSimulator(): void {
    this.stopAllTimers();
    this.simCachedSets = 0;
    this.callbacks.onFlashCountChange(0);
    this.setStatus('SIMULATOR', '20 Hz Binary GATT Simulator active (50 ms/frame)');

    this.simIntervalId = window.setInterval(() => {
      this.emitSimulatorTick();
    }, 50);
  }

  private emitSimulatorTick(): void {
    this.simSeq = (this.simSeq + 1) & 0xff;

    const framesPerRep =
      this.simConfig.preset === 'ECCENTRIC_DROP'
        ? 54
        : this.simConfig.preset === 'MODE_B'
        ? 60
        : 76;

    const targetReached =
      this.simConfig.repTarget > 0 && this.simRepIndex >= this.simConfig.repTarget;

    let forceRelease = false;
    if (targetReached) {
      forceRelease = true;
      this.simReleaseTicks += 1;
      if (this.simReleaseTicks > 80) {
        // After 4 s release window, reset cycle for continuous demo readiness
        this.simRepIndex = 0;
        this.simTickInRep = 0;
        this.simReleaseTicks = 0;
      }
    } else {
      this.simTickInRep += 1;
      if (this.simTickInRep >= framesPerRep) {
        this.simTickInRep = 0;
        this.simRepIndex += 1;
      }
    }

    const phaseInRep = this.simTickInRep / framesPerRep;
    const corrupt = this.injectCorruptNext;
    this.injectCorruptNext = false;

    const dv = buildMockPacket({
      seq: this.simSeq,
      preset: this.simConfig.preset,
      repIndex: this.simRepIndex,
      phaseInRep,
      pulleyK: this.simConfig.pulleyK,
      tareLocked: this.simConfig.tareLocked,
      tLeadSec: this.simConfig.tLeadSec,
      lowBatterySim: this.simConfig.lowBatterySim,
      setId: this.simSetId,
      cachedSets: this.simCachedSets,
      isCachedReplay: false,
      forceRelease,
      corruptCrc: corrupt,
    });

    this.handleIncomingDataView(dv);
  }

  public stopSimulator(): void {
    this.stopAllTimers();
    this.setStatus('DISCONNECTED', '20 Hz simulator stopped');
  }

  public clearFlashCacheBuffer(): void {
    this.simCachedSets = 0;
    this.callbacks.onFlashCountChange(0);
  }

  public disconnect(): void {
    this.stopAllTimers();
    if (this.device) {
      this.device.removeEventListener('gattserverdisconnected', this.boundDisconnectedListener);
      if (this.device.gatt?.connected) {
        this.device.gatt.disconnect();
      }
    }
    this.device = null;
    this.notifyChar = null;
    this.writeChar = null;
    this.isListening = false;
    this.setStatus('DISCONNECTED', 'Disconnected');
  }

  public async sendCommand(
    magicCmd: ControlMagicCmd,
    param1: number,
    repTarget = 0,
    label?: string
  ): Promise<Uint8Array<ArrayBuffer>> {
    const bytes = encode6ByteCommand(magicCmd, param1, repTarget);
    const magicHex = `0x${magicCmd.toString(16).toUpperCase().padStart(2, '0')}`;
    const resolvedLabel = label ?? `${magicHex} Control Write`;

    this.callbacks.onCommandSent({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toLocaleTimeString(),
      label: resolvedLabel,
      magicHex,
      rawHex: toHexString(bytes),
    });

    if (this.writeChar && this.status === 'BLE_LIVE') {
      try {
        await this.writeChar.writeValueWithoutResponse(bytes);
      } catch {
        // Keep UI non-blocking if BLE link drops mid-write
      }
    }

    return bytes;
  }

  /**
   * Simulates a 3-second BLE drop where Host/Left Glove Flash caches 3 sets,
   * then reconnects and replays 3 CRC-valid Flash Replay packets for 0xA4 ACK.
   */
  public triggerSimulatedBleDropAndFlashSync(): void {
    this.stopAllTimers();
    this.simCachedSets = 3;
    this.callbacks.onFlashCountChange(3);
    this.setStatus(
      'OFFLINE_FAILSAFE',
      'BLE LOST — Local ESP-NOW Haptics ON | Host caching 3 sets into 4 MB Flash...'
    );

    let secLeft = 3;
    this.callbacks.onReconnectTick(secLeft);
    this.simDropTimeoutIds.push(
      window.setTimeout(() => {
        this.callbacks.onReconnectTick(2);
      }, 1000),
      window.setTimeout(() => {
        this.callbacks.onReconnectTick(1);
      }, 2000),
      window.setTimeout(() => {
        this.setStatus(
          'SIMULATOR',
          'Reconnected — Burst replaying 3 cached Flash sets with 0xA4 ACK...'
        );
        this.simIntervalId = window.setInterval(() => {
          this.emitSimulatorTick();
        }, 50);

        // Emit 3 distinct cached replay frames spaced 350 ms apart
        const replayConfigs: Array<{
          setId: number;
          preset: SimulatorPreset;
          remainingAfter: number;
          delayMs: number;
        }> = [
          { setId: 7, preset: 'BALANCED', remainingAfter: 2, delayMs: 250 },
          { setId: 8, preset: 'ASYM_RIGHT', remainingAfter: 1, delayMs: 650 },
          { setId: 9, preset: 'MODE_B', remainingAfter: 0, delayMs: 1050 },
        ];

        for (const item of replayConfigs) {
          this.simDropTimeoutIds.push(
            window.setTimeout(() => {
              this.simSeq = (this.simSeq + 1) & 0xff;
              this.simCachedSets = item.remainingAfter;
              this.callbacks.onFlashCountChange(item.remainingAfter);

              const dv = buildMockPacket({
                seq: this.simSeq,
                preset: item.preset,
                repIndex: item.preset === 'ASYM_RIGHT' ? 9 : 4,
                phaseInRep: 0.45,
                pulleyK: this.simConfig.pulleyK,
                tareLocked: true,
                tLeadSec: this.simConfig.tLeadSec,
                lowBatterySim: false,
                setId: item.setId,
                cachedSets: item.remainingAfter,
                isCachedReplay: true,
              });
              this.handleIncomingDataView(dv);

              if (item.remainingAfter === 0) {
                this.setStatus(
                  'SIMULATOR',
                  'Flash Sync Complete (3/3 sets ACKed via 0xA4) — Live 20 Hz HUD'
                );
              }
            }, item.delayMs)
          );
        }
      }, 3000)
    );
  }

  private clearReconnectTimers(): void {
    if (this.reconnectIntervalId !== null) {
      window.clearInterval(this.reconnectIntervalId);
      this.reconnectIntervalId = null;
    }
    if (this.reconnectCountdownId !== null) {
      window.clearInterval(this.reconnectCountdownId);
      this.reconnectCountdownId = null;
    }
  }

  private stopAllTimers(): void {
    this.clearReconnectTimers();
    if (this.simIntervalId !== null) {
      window.clearInterval(this.simIntervalId);
      this.simIntervalId = null;
    }
    for (const tid of this.simDropTimeoutIds) {
      window.clearTimeout(tid);
    }
    this.simDropTimeoutIds = [];
  }

  public dispose(): void {
    this.disconnect();
  }
}
