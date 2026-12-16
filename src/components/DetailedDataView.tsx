import { BIOMECHANICS } from '../ble/gattCodec';
import {
  formatSetTimer,
  formatShortDate,
  translateExercise,
  TRANSLATIONS,
} from '../i18n/translations';
import type { WorkoutStore } from '../store/useWorkoutStore';
import { buildPdfFilename, exportSetToPdf } from '../utils/pdfExport';
import { AsiTrendChart } from './AsiTrendChart';
import {
  AlertTriangleIcon,
  BatteryIcon,
  CableIcon,
  DumbbellIcon,
  FileTextIcon,
  LayersIcon,
  PlayIcon,
  ShieldCheckIcon,
  SquareIcon,
  ZapIcon,
} from './Icons';
import { RepForceChart } from './RepForceChart';

interface DetailedDataViewProps {
  store: WorkoutStore;
}

export function DetailedDataView({ store }: DetailedDataViewProps) {
  const {
    language,
    connectionStatus,
    latestFrame,
    activeMode,
    pulleyK,
    repTarget,
    exerciseName,
    hudSnapshot,
    bufferedFlashCount,
    workoutHistory,
    selectedSet,
    setSelectedSetId,
    actions,
  } = store;

  const t = TRANSLATIONS[language];
  const isModeB = activeMode === 'B';
  const isStreaming = connectionStatus === 'BLE_LIVE' || connectionStatus === 'SIMULATOR';

  const fL = latestFrame?.forceLeftN ?? 0;
  const fR = latestFrame?.forceRightN ?? 0;
  const totalF = fL + fR;
  const maxF = Math.max(fL, fR);
  const aboveDeadband = maxF >= BIOMECHANICS.FORCE_DEADBAND_N;

  const leftSharePct = totalF > 0.1 ? (fL / totalF) * 100 : 50;
  const rightSharePct = 100 - leftSharePct;

  const asiPct = aboveDeadband && latestFrame ? latestFrame.asiPct : 0;
  const absAsi = Math.abs(asiPct);
  const asiAlert = aboveDeadband && absAsi > BIOMECHANICS.ASI_THRESHOLD_PCT;
  const hapticLeft = aboveDeadband && (latestFrame?.hapticLeft || asiPct > BIOMECHANICS.ASI_THRESHOLD_PCT);
  const hapticRight = aboveDeadband && (latestFrame?.hapticRight || asiPct < -BIOMECHANICS.ASI_THRESHOLD_PCT);

  const zoneAPullPct = isModeB
    ? Math.round(24 + Math.min(10, totalF / 30))
    : Math.round(74 + (hudSnapshot.currentPhase === 'CONCENTRIC' ? 6 : 0));
  const zoneBPushPct = 100 - zoneAPullPct;

  const effPulleyK = latestFrame?.pulleyK ?? pulleyK;
  const velStackMs = latestFrame ? latestFrame.velStackMms / 1000 : 0;
  const velHandleMs = velStackMs * effPulleyK;
  const heightMm = latestFrame?.heightMm ?? 0;
  const heightPct = Math.max(4, Math.min(100, Math.round((heightMm / 600) * 100)));
  const pRelLeft = Math.round(Math.abs(fL * velHandleMs));
  const pRelRight = Math.round(Math.abs(fR * velHandleMs));
  const brakeActive = !isModeB && Boolean(latestFrame?.brakeCue);

  const hostBat = latestFrame ? latestFrame.batHostPct : isModeB ? 255 : 92;
  const leftBat = latestFrame ? latestFrame.batLeftPct : 84;
  const rightBat = latestFrame ? latestFrame.batRightPct : 77;

  const nodeBatteries = [
    {
      name: t.node1Pin,
      pct: hostBat === 255 ? null : hostBat,
      status: hostBat === 255 ? t.statusAbsentModeB : isStreaming ? t.statusMaster : t.statusStandby,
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

  const selectedIsModeB = selectedSet.mode === 'B';
  const pdfFilenamePreview = buildPdfFilename(selectedSet, language);

  return (
    <div className="bento-detailed">
      {/* Row 1 (span-12): Telemetry Command Bar */}
      <section className="bento-card span-12 no-print" style={{ padding: '14px 16px' }}>
        <div className="live-strip-row">
          <div className="live-strip-meta">
            <span className={`mode-chip ${isModeB ? 'mode-b' : 'mode-a'}`}>
              {isModeB ? <DumbbellIcon size={13} /> : <CableIcon size={13} />}
              <span>{isModeB ? t.modeBPinless : `${t.modeAPinlessNo} · k=${effPulleyK}`}</span>
            </span>
            <span className="tabular" style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {translateExercise(exerciseName, language)} · {hudSnapshot.repsCompleted}/
              {repTarget > 0 ? repTarget : t.openSetLabel} {t.repsUnit}
            </span>
            {hudSnapshot.setActive && (
              <span className="phase-pill mono" style={{ color: '#7DD3FC' }}>
                {formatSetTimer(hudSnapshot.tutSec)}
              </span>
            )}
            {latestFrame && (
              <span className="mono" style={{ fontSize: '11px', color: '#4ADE80', fontWeight: 700 }}>
                {t.crcOk} · #{latestFrame.seq}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {!hudSnapshot.setActive ? (
              <button
                type="button"
                className="btn btn-start btn-sm"
                onClick={actions.startTrainingSet}
              >
                <PlayIcon size={14} />
                <span>{t.startSet}</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-finish btn-sm"
                onClick={actions.endSetAndAnalyze}
              >
                <SquareIcon size={14} />
                <span>{t.finishSet}</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-surface btn-sm"
              onClick={() => exportSetToPdf(selectedSet, language)}
            >
              <FileTextIcon size={14} />
              <span>{t.exportPdf}</span>
            </button>
          </div>
        </div>

        <div
          className="mono"
          style={{
            fontSize: '10.5px',
            color: 'var(--text-muted)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
          title={`${pdfFilenamePreview}.pdf`}
        >
          {t.pdfFilenameLabel}: {pdfFilenamePreview}.pdf
        </div>
      </section>

      {/* Row 2 Left (span-7): Live Bilateral Force & Palmar Distribution */}
      <section className="bento-card span-7">
        <div className="card-kicker-row">
          <span className="card-kicker">{t.bilateralForceHeading}</span>
          <span className="tabular" style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: 700 }}>
            {t.totalForceLabel}: {totalF.toFixed(1)} N
          </span>
        </div>

        <div className="metric-grid-3">
          <div className="stat-tile">
            <span className="stat-lbl">{t.leftForce}</span>
            <span className="stat-val" style={{ color: '#38BDF8' }}>
              {fL.toFixed(1)} <span style={{ fontSize: '12px', fontWeight: 600 }}>N</span>
            </span>
          </div>

          <div className="stat-tile">
            <span className="stat-lbl">{t.rightForce}</span>
            <span className="stat-val" style={{ color: '#FB923C' }}>
              {fR.toFixed(1)} <span style={{ fontSize: '12px', fontWeight: 600 }}>N</span>
            </span>
          </div>

          <div className={`stat-tile ${asiAlert ? 'alert' : ''}`}>
            <span className="stat-lbl">{t.signedAsi}</span>
            <span
              className="stat-val"
              style={{ color: asiAlert ? '#FDA4AF' : '#4ADE80' }}
            >
              {asiPct > 0 ? `+${asiPct.toFixed(1)}%` : `${asiPct.toFixed(1)}%`}
            </span>
          </div>
        </div>

        {(hapticLeft || hapticRight) && (
          <div
            style={{
              padding: '9px 12px',
              borderRadius: '12px',
              background: 'var(--accent-rose-soft)',
              border: '1px solid var(--accent-rose-border)',
              color: '#FECDD3',
              fontSize: '11.5px',
              fontWeight: 700,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <ZapIcon size={14} />
              <span>{t.hapticTriggeredBanner}</span>
            </span>
            <span>{hapticLeft ? t.hapticLeftBadge : t.hapticRightBadge}</span>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div className="tabular" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 700 }}>
            <span style={{ color: '#38BDF8' }}>
              {language === 'zh-Hant' ? '左' : 'L'} {leftSharePct.toFixed(1)}%
            </span>
            <span style={{ color: 'var(--text-muted)' }}>{t.limit15Label}</span>
            <span style={{ color: '#FB923C' }}>
              {language === 'zh-Hant' ? '右' : 'R'} {rightSharePct.toFixed(1)}%
            </span>
          </div>
          <div className="balance-bar-track">
            <div className="balance-left" style={{ width: `${leftSharePct}%` }} />
            <div className="balance-right" style={{ width: `${rightSharePct}%` }} />
            <div className="limit-tick" style={{ left: '45.95%' }} />
            <div className="limit-tick" style={{ left: '54.05%' }} />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div className="tabular" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 600 }}>
            <span style={{ color: '#4ADE80' }}>
              {t.zoneAPull}: {zoneAPullPct}%
            </span>
            <span style={{ color: '#A5B4FC' }}>
              {t.zoneBPush}: {zoneBPushPct}%
            </span>
          </div>
          <div className="zone-bar-track">
            <div style={{ width: `${zoneAPullPct}%`, background: '#22C55E', transition: 'width 150ms ease-out' }} />
            <div style={{ width: `${zoneBPushPct}%`, background: '#818CF8', transition: 'width 150ms ease-out' }} />
          </div>
        </div>
      </section>

      {/* Row 2 Right (span-5): Mode A Kinematics OR Mode B Notice */}
      {!isModeB ? (
        <section className="bento-card span-5">
          <div className="card-kicker-row">
            <span className="card-kicker">{t.modeAKinematicsHeading}</span>
            <span className="mono" style={{ fontSize: '11px', color: '#7DD3FC', fontWeight: 700, whiteSpace: 'nowrap' }}>
              VL53L1X · k={effPulleyK}
            </span>
          </div>

          <div className="kinematics-split">
            <div className="stack-column-box">
              <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textAlign: 'center' }}>
                {t.stackColumnLabel}
              </span>
              <div className="stack-track">
                <div className="stack-fill" style={{ height: `${heightPct}%` }} />
              </div>
              <span className="display-num" style={{ fontSize: '14px', fontWeight: 700, color: '#7DD3FC' }}>
                {heightMm}mm
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', justifyContent: 'center' }}>
              <div className={`stat-tile ${brakeActive ? 'brake' : ''}`}>
                <span className="stat-lbl">{t.vHandleLabel}</span>
                <span
                  className="stat-val"
                  style={{ color: brakeActive ? '#FDBA74' : 'var(--text-primary)' }}
                >
                  {velHandleMs.toFixed(2)} <span style={{ fontSize: '12px' }}>m/s</span>
                </span>
              </div>

              <div className="stat-tile">
                <span className="stat-lbl">{t.pRelLabel}</span>
                <span className="stat-val" style={{ fontSize: '19px', color: '#7DD3FC' }}>
                  {pRelLeft} / {pRelRight}
                </span>
              </div>
            </div>
          </div>

          {brakeActive && (
            <div
              style={{
                padding: '9px 11px',
                borderRadius: '11px',
                background: 'var(--accent-orange-soft)',
                border: '1px solid var(--accent-orange-border)',
                color: '#FED7AA',
                fontSize: '11.5px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
              }}
            >
              <AlertTriangleIcon size={15} />
              <span>
                {t.brakeActiveBanner} (v_stack {velStackMs.toFixed(2)} m/s)
              </span>
            </div>
          )}
        </section>
      ) : (
        <section className="bento-card span-5" style={{ justifyContent: 'center' }}>
          <div className="card-kicker-row">
            <span className="card-kicker">
              <ShieldCheckIcon size={14} />
              <span>{t.modeBTelemetryHeading}</span>
            </span>
            <span className="mode-chip mode-b">{t.glovesOnly}</span>
          </div>
          <div style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.55 }}>
            {t.modeBNotice}
          </div>
        </section>
      )}

      {/* Row 3 Left (span-6): Per-Rep Force Comparison Bar Chart */}
      <section className="bento-card span-6">
        <div className="card-kicker-row">
          <span className="card-kicker">
            {language === 'zh-Hant'
              ? `第 ${selectedSet.setNumber} 組 · ${t.perRepForceHeading}`
              : `Set #${selectedSet.setNumber} · ${t.perRepForceHeading}`}
          </span>
        </div>

        {workoutHistory.length > 1 && (
          <select
            className="select-dark no-print"
            aria-label={t.perRepForceHeading}
            value={selectedSet.id}
            onChange={(e) => setSelectedSetId(e.target.value)}
          >
            {workoutHistory.slice(0, 10).map((s) => (
              <option key={s.id} value={s.id}>
                {language === 'zh-Hant'
                  ? `第 ${s.setNumber} 組 · ${formatShortDate(s.dateIso, s.displayDate, language)} · ${translateExercise(s.exerciseName, language)} (模式 ${s.mode} · ASI ${s.avgAsiPct.toFixed(1)}%)`
                  : `Set #${s.setNumber} · ${s.displayDate} · ${s.exerciseName} (Mode ${s.mode} · ASI ${s.avgAsiPct.toFixed(1)}%)`}
              </option>
            ))}
          </select>
        )}

        <div className="metric-grid-3">
          <div className="stat-tile">
            <span className="stat-lbl">{t.scoreLabel}</span>
            <span className="stat-val" style={{ color: selectedSet.executionScorePct >= 90 ? '#4ADE80' : '#FDBA74' }}>
              {selectedSet.executionScorePct}%
            </span>
          </div>
          <div className="stat-tile">
            <span className="stat-lbl">{t.tutLabel}</span>
            <span className="stat-val">{selectedSet.tutSec.toFixed(1)}s</span>
          </div>
          <div className="stat-tile">
            <span className="stat-lbl">{t.avgAsiLabel}</span>
            <span className="stat-val" style={{ color: selectedSet.avgAsiPct > 15 ? '#FDA4AF' : '#4ADE80' }}>
              {selectedSet.avgAsiPct.toFixed(1)}%
            </span>
          </div>
        </div>

        <RepForceChart reps={selectedSet.reps} mode={selectedSet.mode} language={language} />

        {!selectedIsModeB && (
          <div className="tabular" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-muted)' }}>
            <span>
              {t.brakeCuesLabel}:{' '}
              <strong style={{ color: selectedSet.brakeCueCount > 0 ? '#FDBA74' : '#4ADE80' }}>
                {selectedSet.brakeCueCount}
              </strong>
              {selectedSet.brakeCueReps.length > 0
                ? ` (${selectedSet.brakeCueReps.map((r) => (language === 'zh-Hant' ? `第${r}下` : `${t.repShort} ${r}`)).join(', ')})`
                : ''}
            </span>
            <span>
              {t.peakPrelLabel}: <strong style={{ color: '#7DD3FC' }}>{selectedSet.peakPrelIndex}</strong>
            </span>
          </div>
        )}
      </section>

      {/* Row 3 Right (span-6): 4-Week Bilateral ASI % Trend Line Chart */}
      <section className="bento-card span-6">
        <div className="card-kicker-row">
          <span className="card-kicker">{t.asiTrendHeading}</span>
          <span style={{ fontSize: '11px', color: '#FDA4AF', fontWeight: 700, whiteSpace: 'nowrap' }}>
            {t.limit15Text}
          </span>
        </div>
        <AsiTrendChart history={workoutHistory} language={language} />
      </section>

      {/* Row 4 Left (span-5): 3-Node Battery Pods */}
      <section className="bento-card span-5">
        <div className="card-kicker-row">
          <span className="card-kicker">
            <BatteryIcon size={14} />
            <span>{t.gearStatus}</span>
          </span>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>3 × 500 mAh LiPo</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {nodeBatteries.map((node) => {
            const lowBat = node.pct !== null && node.pct <= BIOMECHANICS.LOW_BAT_THRESHOLD_PCT;
            const fillPct = node.pct !== null ? Math.max(4, Math.min(100, node.pct)) : 0;
            return (
              <div
                key={node.name}
                style={{
                  padding: '12px 13px',
                  borderRadius: '14px',
                  background: 'var(--surface-inset)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '7px',
                  opacity: node.pct === null ? 0.55 : 1,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{node.name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{node.status}</div>
                  </div>
                  {node.pct === null ? (
                    <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>{t.absentShort}</span>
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
                          fontSize: '16px',
                          fontWeight: 700,
                          color: lowBat ? '#FDBA74' : '#4ADE80',
                        }}
                      >
                        {node.pct}%
                      </span>
                    </div>
                  )}
                </div>

                {node.pct !== null && (
                  <div style={{ height: '5px', borderRadius: '999px', background: 'rgba(148, 163, 184, 0.14)', overflow: 'hidden' }}>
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

      {/* Row 4 Right (span-7): 10-Set Offline Flash Cache & History */}
      <section className="bento-card span-7">
        <div className="card-kicker-row">
          <span className="card-kicker">
            <LayersIcon size={14} />
            <span>{t.nodeBatteriesHeading}</span>
          </span>
          <span className="tabular" style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, whiteSpace: 'nowrap' }}>
            {bufferedFlashCount}/10 {t.bufferedSuffix}
          </span>
        </div>

        <div className="flash-dots" aria-label={t.nodeBatteriesHeading}>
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
                onClick={() => setSelectedSetId(item.id)}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {formatShortDate(item.dateIso, item.displayDate, language)}
                    {timeLabel ? ` · ${timeLabel}` : ''} · {translateExercise(item.exerciseName, language)}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '10.5px', fontWeight: 700, color: item.mode === 'B' ? '#DDD6FE' : '#7DD3FC' }}>
                      {language === 'zh-Hant' ? `模式 ${item.mode}` : `Mode ${item.mode}`}
                    </span>
                    <span className="tabular" style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                      · {item.repsCompleted} {t.repsUnit}
                    </span>
                    <span
                      style={{
                        fontSize: '10px',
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
                      fontSize: '16px',
                      fontWeight: 700,
                      color: item.avgAsiPct > 15 ? '#FDA4AF' : '#4ADE80',
                    }}
                  >
                    {item.avgAsiPct.toFixed(1)}%
                  </div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{t.asiShort}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
