import { useEffect } from 'react';
import { BIOMECHANICS } from '../ble/gattCodec';
import { TRANSLATIONS } from '../i18n/translations';
import type { WorkoutStore } from '../store/useWorkoutStore';
import {
  BatteryIcon,
  CableIcon,
  DumbbellIcon,
  LayersIcon,
  SlidersIcon,
  XIcon,
} from './Icons';

interface HardwareStatusDrawerProps {
  store: WorkoutStore;
  open: boolean;
  onClose: () => void;
  onOpenDevicesTab: () => void;
  onOpenSettings: () => void;
}

export function HardwareStatusDrawer({
  store,
  open,
  onClose,
  onOpenDevicesTab,
  onOpenSettings,
}: HardwareStatusDrawerProps) {
  const {
    language,
    connectionStatus,
    latestFrame,
    activeMode,
    bufferedFlashCount,
  } = store;
  const t = TRANSLATIONS[language];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isModeB = activeMode === 'B';
  const isStreaming = connectionStatus === 'BLE_LIVE' || connectionStatus === 'SIMULATOR';

  const hostBat = latestFrame ? latestFrame.batHostPct : isModeB ? 255 : 92;
  const leftBat = latestFrame ? latestFrame.batLeftPct : 84;
  const rightBat = latestFrame ? latestFrame.batRightPct : 77;

  const nodes = [
    {
      name: t.node1Pin,
      pct: hostBat === 255 ? null : hostBat,
      role: hostBat === 255 ? t.statusAbsentModeB : isStreaming ? t.statusMaster : t.statusStandby,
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

  const connClass =
    connectionStatus === 'BLE_LIVE'
      ? 'live'
      : connectionStatus === 'SIMULATOR'
      ? 'sim'
      : connectionStatus === 'OFFLINE_FAILSAFE'
      ? 'failsafe'
      : 'offline';

  const connLabel =
    connectionStatus === 'BLE_LIVE'
      ? t.connLive
      : connectionStatus === 'SIMULATOR'
      ? t.connSim
      : connectionStatus === 'OFFLINE_FAILSAFE'
      ? t.connFailSafe
      : connectionStatus === 'CONNECTING'
      ? t.connPairing
      : t.connOffline;

  return (
    <>
      <div className="drawer-scrim" onClick={onClose} />

      <aside
        className="settings-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={t.hwDrawerTitle}
      >
        <div className="drawer-header">
          <div>
            <div
              style={{
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: '#4ADE80',
              }}
            >
              {t.hwDrawerKicker}
            </div>
            <div
              style={{
                fontFamily: 'var(--display)',
                fontSize: '22px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                marginTop: '2px',
              }}
            >
              {t.hwDrawerTitle}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-surface btn-sm"
            aria-label={t.done}
            onClick={onClose}
          >
            <XIcon size={15} />
            <span>{t.done}</span>
          </button>
        </div>

        <div className="drawer-body">
          {/* Mode + Connection Summary Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
            <span className={`mode-chip ${isModeB ? 'mode-b' : 'mode-a'}`}>
              {isModeB ? <DumbbellIcon size={13} /> : <CableIcon size={13} />}
              <span>{isModeB ? t.modeBPinless : t.modeAPinlessNo}</span>
            </span>
            <span className={`conn-chip ${connClass}`}>
              <span className="conn-dot" />
              {connLabel}
            </span>
          </div>

          {/* 3-Node Battery Cards */}
          <div className="bento-card" style={{ padding: '18px', gap: '12px' }}>
            <div className="card-kicker-row">
              <span className="card-kicker">
                <BatteryIcon size={14} />
                <span>{t.gearStatus}</span>
              </span>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>3 × 500 mAh LiPo</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {nodes.map((node) => {
                const lowBat = node.pct !== null && node.pct <= BIOMECHANICS.LOW_BAT_THRESHOLD_PCT;
                const fillPct = node.pct !== null ? Math.max(4, Math.min(100, node.pct)) : 0;
                return (
                  <div
                    key={node.name}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '14px',
                      background: 'var(--surface-inset)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      opacity: node.pct === null ? 0.56 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {node.name}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {node.role}
                        </div>
                      </div>
                      {node.pct === null ? (
                        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
                          {t.absentShort}
                        </span>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                          {lowBat && (
                            <span
                              style={{
                                fontSize: '10px',
                                fontWeight: 700,
                                padding: '2px 7px',
                                borderRadius: '999px',
                                background: 'var(--accent-orange-soft)',
                                color: '#FDBA74',
                                border: '1px solid var(--accent-orange-border)',
                              }}
                            >
                              &lt;3.4V
                            </span>
                          )}
                          <span
                            className="display-num"
                            style={{
                              fontSize: '20px',
                              fontWeight: 800,
                              color: lowBat ? '#FDBA74' : '#4ADE80',
                            }}
                          >
                            {node.pct}%
                          </span>
                        </div>
                      )}
                    </div>

                    {node.pct !== null && (
                      <div
                        style={{
                          height: '8px',
                          borderRadius: '999px',
                          background: 'rgba(148, 163, 184, 0.14)',
                          overflow: 'hidden',
                        }}
                      >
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

          {/* 10-Set Offline Flash Cache Summary */}
          <div className="bento-card" style={{ padding: '18px', gap: '10px' }}>
            <div className="card-kicker-row">
              <span className="card-kicker">
                <LayersIcon size={14} />
                <span>{t.flashSyncCardTitle}</span>
              </span>
              <span className="tabular" style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 700 }}>
                {bufferedFlashCount}/10 {t.bufferedSuffix}
              </span>
            </div>
            <div className="flash-dots" aria-label={t.flashSyncCardTitle}>
              {Array.from({ length: 10 }, (_, i) => (
                <div key={i} className={`flash-dot ${i < bufferedFlashCount ? 'filled' : ''}`} />
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '4px' }}>
            <button
              type="button"
              className="btn btn-connect"
              style={{ width: '100%' }}
              onClick={onOpenDevicesTab}
            >
              <BatteryIcon size={16} />
              <span>{t.goToDevicesTab}</span>
            </button>
            <button
              type="button"
              className="btn btn-surface"
              style={{ width: '100%' }}
              onClick={onOpenSettings}
            >
              <SlidersIcon size={16} />
              <span>{t.openConsoleBtn}</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
