import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { BIOMECHANICS } from '../ble/gattCodec';
import { MODE_A_PRESETS, MODE_B_PRESETS } from '../data/exercisePresets';
import { DIALOG_CLOSEDBY_ANY, useModalDialog } from '../hooks/useModalDialog';
import { TRANSLATIONS } from '../i18n/translations';
import type { WorkoutStore } from '../store/useWorkoutStore';
import type { Language, PulleyRatio, SimulatorPreset } from '../types/telemetry';
import {
  ActivityIcon,
  BatteryIcon,
  BluetoothIcon,
  CheckCircleIcon,
  CopyIcon,
  ExternalLinkIcon,
  LayersIcon,
  RefreshCwIcon,
  SlidersIcon,
  TrashIcon,
  XIcon,
} from './Icons';

interface SettingsDrawerProps {
  store: WorkoutStore;
}

export function SettingsDrawer({ store }: SettingsDrawerProps) {
  const {
    language,
    setLanguage,
    bleSupport,
    drawerOpen,
    setDrawerOpen,
    connectionStatus,
    statusMessage,
    latestFrame,
    activeMode,
    packetStats,
    lastCrcErrorHex,
    commandLogs,
    pulleyK,
    bleAutoPause,
    tLeadSec,
    repTarget,
    selectedPreset,
    tareLocked,
    tareCountdownSec,
    simPreset,
    lowBatterySim,
    bufferedFlashCount,
    workoutHistory,
    actions,
  } = store;

  const t = TRANSLATIONS[language];
  const [copyToast, setCopyToast] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const scenarioId = useId();
  const exerciseId = useId();
  const tLeadId = useId();

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleClose = useCallback(() => {
    setDrawerOpen(false);
  }, [setDrawerOpen]);

  useModalDialog(dialogRef, drawerOpen, handleClose);

  const isSimRunning = connectionStatus === 'SIMULATOR';
  const isBleConnected = connectionStatus === 'BLE_LIVE';
  const isConnecting = connectionStatus === 'CONNECTING';
  const isModeB = activeMode === 'B';
  const isStreaming = isBleConnected || isSimRunning;

  const hostBat = latestFrame ? latestFrame.batHostPct : isModeB ? 255 : 92;
  const leftBat = latestFrame ? latestFrame.batLeftPct : 84;
  const rightBat = latestFrame ? latestFrame.batRightPct : 77;
  const drawerNodes = [
    {
      name: t.node1Pin,
      pct: hostBat === 255 ? null : hostBat,
      role:
        hostBat === 255
          ? t.statusAbsentModeB
          : isStreaming
          ? t.statusMaster
          : t.statusStandby,
    },
    {
      name: t.node2LeftGlove,
      pct: leftBat,
      role: isModeB ? t.statusAutoHost : t.statusSlave,
    },
    {
      name: t.node3RightGlove,
      pct: rightBat,
      role: t.statusSlave,
    },
  ];

  const currentHref = typeof window !== 'undefined' ? window.location.href : '';
  const bluefyUrl = currentHref
    ? `bluefy://open?url=${encodeURIComponent(currentHref)}`
    : 'bluefy://';

  const handleCopyUrl = async () => {
    if (!currentHref) return;
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(currentHref);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = currentHref;
        ta.setAttribute('readonly', 'true');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopyToast(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopyToast(false), 2500);
    }
  };

  const presetOptions: Array<{ value: SimulatorPreset; label: string }> = [
    { value: 'BALANCED', label: t.presetBalanced },
    { value: 'ASYM_RIGHT', label: t.presetAsymRight },
    { value: 'ECCENTRIC_DROP', label: t.presetEccDrop },
    { value: 'MODE_B', label: t.presetModeB },
  ];

  const adaptiveHeightMm = Math.max(
    BIOMECHANICS.BRAKE_MIN_HEIGHT_MM,
    Math.round(0.5 * tLeadSec * 1000)
  );

  return (
    <dialog
      ref={dialogRef}
      id="settings-drawer-dialog"
      className="native-drawer-dialog"
      aria-labelledby={titleId}
      {...DIALOG_CLOSEDBY_ANY}
    >
      <div className="drawer-header">
        <div>
          <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#7DD3FC' }}>
            {t.drawerKicker}
          </div>
          <h1 id={titleId} className="dialog-heading" style={{ fontSize: '20px', marginTop: '2px' }}>
            {t.drawerTitle}
          </h1>
        </div>
        <button
          type="button"
          autoFocus
          className="btn btn-surface btn-sm"
          aria-label={t.closeDrawerAria}
          onClick={handleClose}
        >
          <XIcon size={15} />
          <span>{t.done}</span>
        </button>
      </div>

      <div className="drawer-body">
          {/* 0a. 3-Node Live Battery Bars */}
          <div className="bento-card" style={{ padding: '16px', gap: '10px' }}>
            <div className="card-kicker-row">
              <h2 className="card-kicker">
                <BatteryIcon size={14} />
                <span>{t.gearStatus}</span>
              </h2>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>3 × 500 mAh LiPo</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {drawerNodes.map((node) => {
                const lowBat = node.pct !== null && node.pct <= BIOMECHANICS.LOW_BAT_THRESHOLD_PCT;
                const fillPct = node.pct !== null ? Math.max(4, Math.min(100, node.pct)) : 0;
                return (
                  <div
                    key={node.name}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '12px',
                      background: 'var(--surface-inset)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      opacity: node.pct === null ? 0.55 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <div>
                        <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {node.name}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{node.role}</div>
                      </div>
                      {node.pct === null ? (
                        <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)' }}>
                          {t.absentShort}
                        </span>
                      ) : (
                        <span
                          className="display-num"
                          style={{
                            fontSize: '18px',
                            fontWeight: 800,
                            color: lowBat ? '#FDBA74' : '#4ADE80',
                          }}
                        >
                          {node.pct}%
                        </span>
                      )}
                    </div>
                    {node.pct !== null && (
                      <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(148, 163, 184, 0.14)', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${fillPct}%`,
                            height: '100%',
                            borderRadius: '999px',
                            background: lowBat ? 'var(--accent-orange)' : 'var(--accent-green)',
                            transition: 'width 200ms ease-out',
                          }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 0b. Language Selector */}
          <div className="bento-card" style={{ padding: '14px 16px', gap: '10px' }}>
            <h2 className="card-kicker">{t.languageLabel}</h2>
            <div className="seg-group">
              {([
                { id: 'en' as Language, label: 'English' },
                { id: 'zh-Hant' as Language, label: '繁體中文' },
              ]).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`seg-btn ${language === opt.id ? 'active' : ''}`}
                  onClick={() => setLanguage(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 1. BLE Connection & iOS Bluefy Fallback */}
          <div className="bento-card" style={{ padding: '16px', gap: '10px' }}>
            <div className="card-kicker-row">
              <h2 className="card-kicker">
                <BluetoothIcon size={14} />
                <span>{t.webBleTitle}</span>
              </h2>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>
                {language === 'zh-Hant' ? `模式 ${activeMode}` : `Mode ${activeMode}`}
              </span>
            </div>

            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{statusMessage}</div>

            {!bleSupport.isSupported && (
              <div className="compat-card" style={{ padding: '12px' }}>
                <div style={{ fontWeight: 700 }}>
                  {bleSupport.isIos ? t.iosBluefyDrawerTip : t.browserNoBleDrawerTip}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {bleSupport.isIos && (
                    <a href={bluefyUrl} className="btn btn-start btn-sm" style={{ textDecoration: 'none' }}>
                      <ExternalLinkIcon size={14} />
                      <span>{t.openInBluefy}</span>
                    </a>
                  )}
                  <button type="button" className="btn btn-surface btn-sm" onClick={() => void handleCopyUrl()}>
                    {copyToast ? <CheckCircleIcon size={14} /> : <CopyIcon size={14} />}
                    <span>{copyToast ? t.linkCopiedShort : t.copyHttpsLink}</span>
                  </button>
                </div>
                {copyToast && (
                  <div role="status" aria-live="polite" style={{ fontSize: '11.5px', fontWeight: 700, color: '#86EFAC' }}>
                    {t.linkCopiedToast}
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-start btn-sm"
                disabled={!bleSupport.isSupported || isConnecting}
                onClick={() =>
                  isBleConnected ? actions.disconnect() : void actions.connectBle()
                }
              >
                {isConnecting
                  ? t.scanningShort
                  : isBleConnected
                  ? t.disconnectBle
                  : t.connectEsp32}
              </button>

              <button
                type="button"
                className={`btn btn-sm ${isSimRunning ? 'btn-finish' : 'btn-connect'}`}
                onClick={() =>
                  isSimRunning ? actions.stopSimulator() : actions.startSimulator()
                }
              >
                {isSimRunning ? t.stopSim : t.startSim}
              </button>
            </div>
          </div>

          {/* 2. Pre-Hardware 20 Hz Simulator */}
          <div className="bento-card" style={{ padding: '16px', gap: '10px' }}>
            <div className="card-kicker-row">
              <label htmlFor={scenarioId} className="card-kicker">
                <ActivityIcon size={14} />
                <span>{t.simScenariosTitle}</span>
              </label>
              <span className="mono" style={{ fontSize: '11px', color: '#7DD3FC', fontWeight: 700 }}>
                {isSimRunning ? `${packetStats.hzEstimate.toFixed(1)} Hz` : t.idle}
              </span>
            </div>

            <select
              id={scenarioId}
              className="select-dark"
              value={simPreset}
              onChange={(e) => actions.setSimPreset(e.target.value as SimulatorPreset)}
            >
              {presetOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="btn btn-amber btn-sm"
              onClick={actions.triggerSimBleDropAndSync}
            >
              <RefreshCwIcon size={14} />
              <span>{t.simBleDropBtn}</span>
            </button>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <button
                type="button"
                className={`btn btn-sm ${lowBatterySim ? 'btn-amber' : 'btn-surface'}`}
                onClick={() => actions.setLowBatterySim(!lowBatterySim)}
              >
                {lowBatterySim ? t.lowBatOn : t.simLowBat}
              </button>
              {simPreset === 'ASYM_RIGHT' && (
                <button
                  type="button"
                  className="btn btn-surface btn-sm"
                  onClick={actions.skipToFatiguePhase}
                >
                  {t.skipFatigue}
                </button>
              )}
              <button
                type="button"
                className="btn btn-surface btn-sm"
                onClick={actions.injectCorruptPacket}
              >
                {t.injectBadCrc}
              </button>
              <button
                type="button"
                className="btn btn-surface btn-sm"
                onClick={() => {
                  setConfirmingClear(false);
                  actions.resetDemoHistory();
                }}
              >
                {t.resetHistory}
              </button>
              <button
                type="button"
                className="btn btn-danger-subtle btn-sm"
                disabled={workoutHistory.length === 0 && bufferedFlashCount === 0}
                onClick={() => setConfirmingClear(true)}
              >
                <TrashIcon size={14} />
                <span>{t.clearCacheBtn}</span>
              </button>
            </div>

            {confirmingClear && (workoutHistory.length > 0 || bufferedFlashCount > 0) && (
              <div className="cache-confirm-bar disclosure-enter" role="alertdialog" aria-label={t.clearCacheBtn}>
                <span className="cache-confirm-text">{t.clearCacheConfirmPrompt}</span>
                <div className="cache-confirm-actions">
                  <button
                    type="button"
                    className="btn btn-surface btn-compact"
                    onClick={() => setConfirmingClear(false)}
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-solid btn-compact"
                    onClick={() => {
                      actions.clearCachedHistory();
                      setConfirmingClear(false);
                    }}
                  >
                    <TrashIcon size={14} />
                    <span>{t.clearCacheConfirmBtn}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="metric-grid-3 tabular" style={{ gap: '8px' }}>
              <div className="stat-tile" style={{ padding: '9px' }}>
                <span className="stat-lbl">{t.rxLabel}</span>
                <span style={{ fontSize: '15px', fontWeight: 700 }}>{packetStats.rxCount}</span>
              </div>
              <div className="stat-tile" style={{ padding: '9px' }}>
                <span className="stat-lbl">{t.dropLabel}</span>
                <span style={{ fontSize: '15px', fontWeight: 700, color: packetStats.droppedCount > 0 ? '#FDBA74' : '#4ADE80' }}>
                  {packetStats.droppedCount}
                </span>
              </div>
              <div className="stat-tile" style={{ padding: '9px' }}>
                <span className="stat-lbl">{t.crcErrLabel}</span>
                <span style={{ fontSize: '15px', fontWeight: 700, color: packetStats.crcErrorCount > 0 ? '#FDA4AF' : '#4ADE80' }}>
                  {packetStats.crcErrorCount}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Hardware Calibration & Pre-Set Controls */}
          <div className="bento-card" style={{ padding: '16px', gap: '12px' }}>
            <div className="card-kicker-row">
              <h2 className="card-kicker">
                <SlidersIcon size={14} />
                <span>{t.calibrationTitle}</span>
              </h2>
              <span style={{ fontSize: '11px', color: tareLocked ? '#4ADE80' : '#FDBA74', fontWeight: 700 }}>
                {tareCountdownSec !== null
                  ? `${t.taringProgress} ${tareCountdownSec.toFixed(1)}s`
                  : tareLocked
                  ? t.tareLocked
                  : t.tareOpen}
              </span>
            </div>

            <button
              type="button"
              className="btn btn-surface btn-sm"
              disabled={tareCountdownSec !== null}
              onClick={actions.triggerGripTare}
            >
              {tareCountdownSec !== null
                ? `${t.holdGripTaring} (${tareCountdownSec.toFixed(1)}s)...`
                : t.retareBtn}
            </button>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor={exerciseId} style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                {t.exerciseLabel}
              </label>
              <select
                id={exerciseId}
                className="select-dark"
                value={selectedPreset.id}
                onChange={(e) => actions.selectExercisePreset(e.target.value)}
              >
                <optgroup label={t.presetGroupModeA}>
                  {MODE_A_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {language === 'zh-Hant' ? `${p.zhName} (k=${p.defaultPulleyK})` : `${p.enName} (k=${p.defaultPulleyK})`}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={t.presetGroupModeB}>
                  {MODE_B_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {language === 'zh-Hant' ? p.zhName : p.enName}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', fontWeight: 700 }}>
                <span style={{ color: 'var(--text-secondary)' }}>{t.pulleyRatioLabel}</span>
                <span style={{ color: 'var(--text-muted)' }}>{isModeB ? t.modeAOnly : `k=${pulleyK}`}</span>
              </div>
              <div className="seg-group">
                {([1, 2] as PulleyRatio[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`seg-btn ${pulleyK === k ? 'active' : ''}`}
                    disabled={isModeB}
                    onClick={() => actions.setPulleyRatio(k)}
                  >
                    {k === 1 ? '1:1 (k=1)' : '2:1 (k=2)'}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', fontWeight: 700 }}>
                <span style={{ color: 'var(--text-secondary)' }}>{t.midRepPolicyLabel}</span>
                <span style={{ color: '#4ADE80' }}>{bleAutoPause ? '<10 ms' : '<15 ms'}</span>
              </div>
              <div className="seg-group">
                <button
                  type="button"
                  className={`seg-btn ${bleAutoPause ? 'active' : ''}`}
                  onClick={() => actions.setBleAutoPause(true)}
                >
                  {t.autoPauseShort}
                </button>
                <button
                  type="button"
                  className={`seg-btn ${!bleAutoPause ? 'active' : ''}`}
                  onClick={() => actions.setBleAutoPause(false)}
                >
                  {t.live20HzShort}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', opacity: isModeB ? 0.5 : 1 }}>
              <label
                htmlFor={tLeadId}
                style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', fontWeight: 700 }}
              >
                <span style={{ color: 'var(--text-secondary)' }}>{t.tLeadLabel}</span>
                <span className="tabular" style={{ color: '#7DD3FC' }}>
                  {tLeadSec.toFixed(2)} s ({adaptiveHeightMm} mm)
                </span>
              </label>
              <input
                id={tLeadId}
                type="range"
                className="range-input"
                min={0.3}
                max={0.5}
                step={0.01}
                disabled={isModeB}
                value={tLeadSec}
                onChange={(e) => actions.setTLeadSec(Number(e.target.value))}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                {t.targetRepsLabel}
              </span>
              <div className="seg-group">
                {[8, 10, 12, 0].map((target) => (
                  <button
                    key={target}
                    type="button"
                    className={`seg-btn tabular ${repTarget === target ? 'active' : ''}`}
                    onClick={() => actions.setRepTarget(target)}
                  >
                    {target === 0 ? t.openSetLabel : target}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 4. Raw 16-Byte Notify & 6-Byte Write Hex Inspector */}
          <div className="bento-card" style={{ padding: '16px', gap: '10px' }}>
            <div className="card-kicker-row">
              <h2 className="card-kicker">
                <LayersIcon size={14} />
                <span>{t.rawGattTitle}</span>
              </h2>
              {latestFrame && (
                <span className="mono" style={{ fontSize: '10.5px', color: '#4ADE80', fontWeight: 700 }}>
                  {t.crcPassShort} · #{latestFrame.seq}
                </span>
              )}
            </div>

            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>
              {t.notifyTitle}
            </div>
            <div className="hex-box" style={{ color: '#7DD3FC' }}>
              {latestFrame ? latestFrame.rawHex : t.waitingNotify}
            </div>

            {lastCrcErrorHex && (
              <div className="mono" style={{ fontSize: '10.5px', color: '#FDA4AF' }}>
                {t.discardedCrc} {lastCrcErrorHex}
              </div>
            )}

            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, marginTop: '4px' }}>
              {t.writeTitle}
            </div>
            {commandLogs.length === 0 ? (
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                {t.noWritesYet}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '190px', overflowY: 'auto' }}>
                {commandLogs.map((cmd) => (
                  <div key={cmd.id} className="hex-box" style={{ padding: '7px 9px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#86EFAC' }}>
                      <span>{cmd.label}</span>
                      <span style={{ color: 'var(--text-muted)' }}>{cmd.timestamp}</span>
                    </div>
                    <div style={{ color: '#FDBA74', marginTop: '2px' }}>{cmd.rawHex}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
      </div>
    </dialog>
  );
}
