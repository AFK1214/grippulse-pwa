import { BIOMECHANICS } from '../ble/gattCodec';
import {
  formatShortDate,
  translateExercise,
  TRANSLATIONS,
} from '../i18n/translations';
import type { WorkoutStore } from '../store/useWorkoutStore';
import { BatteryIcon, LayersIcon } from './Icons';

interface SyncDevicesTabProps {
  store: WorkoutStore;
  onSelectSetForAnalytics: () => void;
}

export function SyncDevicesTab({
  store,
  onSelectSetForAnalytics,
}: SyncDevicesTabProps) {
  const {
    language,
    connectionStatus,
    latestFrame,
    activeMode,
    bufferedFlashCount,
    workoutHistory,
    selectedSet,
    setSelectedSetId,
  } = store;

  const t = TRANSLATIONS[language];
  const isModeB = activeMode === 'B';
  const isStreaming = connectionStatus === 'BLE_LIVE' || connectionStatus === 'SIMULATOR';

  const hostBat = latestFrame ? latestFrame.batHostPct : isModeB ? 255 : 92;
  const leftBat = latestFrame ? latestFrame.batLeftPct : 84;
  const rightBat = latestFrame ? latestFrame.batRightPct : 77;

  const nodeBatteries = [
    {
      name: t.node1Pin,
      pct: hostBat === 255 ? null : hostBat,
      status:
        hostBat === 255 ? t.statusAbsentModeB : isStreaming ? t.statusMaster : t.statusStandby,
    },
    {
      name: t.node2LeftGlove,
      pct: leftBat,
      status: isModeB ? t.statusAutoHost : t.statusSlave,
    },
    {
      name: t.node3RightGlove,
      pct: rightBat,
      status: t.statusSlave,
    },
  ];

  return (
    <div className="bento-detailed">
      {/* 3-Node Battery Status Details */}
      <section className="bento-card span-5">
        <div className="card-kicker-row">
          <span className="card-kicker">
            <BatteryIcon size={14} />
            <span>{t.gearStatus}</span>
          </span>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>3 × 500 mAh LiPo</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {nodeBatteries.map((node) => {
            const lowBat = node.pct !== null && node.pct <= BIOMECHANICS.LOW_BAT_THRESHOLD_PCT;
            const fillPct = node.pct !== null ? Math.max(4, Math.min(100, node.pct)) : 0;
            return (
              <div
                key={node.name}
                style={{
                  padding: '14px',
                  borderRadius: '14px',
                  background: 'var(--surface-inset)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  opacity: node.pct === null ? 0.55 : 1,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{node.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{node.status}</div>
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
                      height: '6px',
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
      </section>

      {/* 10-Set Offline Flash Cache Sync Log */}
      <section className="bento-card span-7">
        <div className="card-kicker-row">
          <span className="card-kicker">
            <LayersIcon size={14} />
            <span>{t.flashSyncCardTitle}</span>
          </span>
          <span
            className="tabular"
            style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 700, whiteSpace: 'nowrap' }}
          >
            {bufferedFlashCount}/10 {t.bufferedSuffix}
          </span>
        </div>

        <div className="flash-dots" aria-label={t.flashSyncCardTitle}>
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className={`flash-dot ${i < bufferedFlashCount ? 'filled' : ''}`} />
          ))}
        </div>

        <div className="history-list">
          {workoutHistory.map((item) => {
            const parsedDate = new Date(item.dateIso);
            const timeLabel = Number.isNaN(parsedDate.getTime())
              ? ''
              : parsedDate.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false,
                });
            const isSelected = item.id === selectedSet.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`history-row ${isSelected ? 'selected' : ''}`}
                onClick={() => {
                  setSelectedSetId(item.id);
                  onSelectSetForAnalytics();
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {formatShortDate(item.dateIso, item.displayDate, language)}
                    {timeLabel ? ` · ${timeLabel}` : ''} · {translateExercise(item.exerciseName, language)}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: item.mode === 'B' ? '#DDD6FE' : '#7DD3FC',
                      }}
                    >
                      {language === 'zh-Hant' ? `模式 ${item.mode}` : `Mode ${item.mode}`}
                    </span>
                    <span className="tabular" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      · {item.repsCompleted} {t.repsUnit}
                    </span>
                    <span
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 700,
                        padding: '1px 7px',
                        borderRadius: '999px',
                        background:
                          item.syncSource === 'FLASH_SYNC'
                            ? 'var(--accent-orange-soft)'
                            : 'var(--accent-green-soft)',
                        color: item.syncSource === 'FLASH_SYNC' ? '#FDBA74' : '#86EFAC',
                      }}
                    >
                      {item.syncSource === 'FLASH_SYNC' ? t.syncFlashBadge : t.syncLiveBadge}
                    </span>
                  </div>
                </div>
                <div className="tabular" style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div
                    className="display-num"
                    style={{
                      fontSize: '18px',
                      fontWeight: 800,
                      color: item.avgAsiPct > 15 ? '#FDA4AF' : '#4ADE80',
                    }}
                  >
                    {item.avgAsiPct.toFixed(1)}%
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{t.asiShort}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
