import { useState } from 'react';
import { BIOMECHANICS } from '../ble/gattCodec';
import {
  formatSetTimer,
  formatShortDate,
  translateExercise,
  TRANSLATIONS,
} from '../i18n/translations';
import type { WorkoutStore } from '../store/useWorkoutStore';
import { buildPdfFilename } from '../utils/pdfExport';
import { AsiTrendChart } from './AsiTrendChart';
import {
  ActivityIcon,
  AlertTriangleIcon,
  BarChartIcon,
  BatteryIcon,
  CableIcon,
  ChevronDownIcon,
  DumbbellIcon,
  FileTextIcon,
  LayersIcon,
  PlayIcon,
  ShieldCheckIcon,
  SquareIcon,
  ZapIcon,
} from './Icons';
import { PdfExportModal } from './PdfExportModal';
import { RepForceChart } from './RepForceChart';

export type DetailedSubTab = 'live' | 'analysis' | 'devices';

interface DetailedDataViewProps {
  store: WorkoutStore;
  activeTab: DetailedSubTab;
  onTabChange: (tab: DetailedSubTab) => void;
  onOpenPresetModal: () => void;
}

export function DetailedDataView({
  store,
  activeTab,
  onTabChange,
  onOpenPresetModal,
}: DetailedDataViewProps) {
  const {
    language,
    connectionStatus,
    latestFrame,
    activeMode,
    pulleyK,
    primaryZone,
    tLeadSec,
    repTarget,
    exerciseName,
    hudSnapshot,
    bufferedFlashCount,
    workoutHistory,
    selectedSet,
    setSelectedSetId,
    actions,
  } = store;

  const [showAdvDist, setShowAdvDist] = useState(false);
  const [showAdvKinematics, setShowAdvKinematics] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);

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
  const hapticLeft =
    aboveDeadband && (latestFrame?.hapticLeft || asiPct > BIOMECHANICS.ASI_THRESHOLD_PCT);
  const hapticRight =
    aboveDeadband && (latestFrame?.hapticRight || asiPct < -BIOMECHANICS.ASI_THRESHOLD_PCT);

  const zoneAPullPct =
    primaryZone === 'A'
      ? Math.round(74 + (hudSnapshot.currentPhase === 'CONCENTRIC' ? 6 : 0))
      : Math.round(24 + Math.min(8, totalF / 35));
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

  const selectedIsModeB = selectedSet.mode === 'B';
  const pdfFilenamePreview = buildPdfFilename(selectedSet, language);

  return (
    <div className="bento-detailed">
      {/* Compact Command Strip */}
      <section className="bento-card span-12 no-print" style={{ padding: '14px 18px', gap: '10px' }}>
        <div className="live-strip-row">
          <div className="live-strip-meta">
            <button
              type="button"
              className="exercise-preset-pill"
              aria-label={t.changeExerciseAria}
              title={t.changeExerciseAria}
              onClick={onOpenPresetModal}
            >
              <span className={`mode-chip ${isModeB ? 'mode-b' : 'mode-a'}`}>
                {isModeB ? <DumbbellIcon size={13} /> : <CableIcon size={13} />}
                <span>{isModeB ? t.modeBPinless : `${t.modeAPinlessNo} · k=${effPulleyK}`}</span>
              </span>
              <span className="exercise-pill-sep" aria-hidden="true">|</span>
              <span className="exercise-pill-text tabular">
                {translateExercise(exerciseName, language)} · {hudSnapshot.repsCompleted}/
                {repTarget > 0 ? repTarget : t.openSetLabel} {t.repsUnit}
              </span>
              <ChevronDownIcon size={15} />
            </button>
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
              title={`${t.pdfFilenameLabel}: ${pdfFilenamePreview}.pdf`}
              onClick={() => setPdfModalOpen(true)}
            >
              <FileTextIcon size={14} />
              <span>{t.exportPdf}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 3-Tab Detailed Navigation Bar */}
      <nav
        className="subtab-bar span-12 no-print"
        role="tablist"
        aria-label="Detailed telemetry sections"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'live'}
          className={`subtab-btn ${activeTab === 'live' ? 'active' : ''}`}
          onClick={() => onTabChange('live')}
        >
          <ActivityIcon size={15} />
          <span>{t.tabLiveTraining}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'analysis'}
          className={`subtab-btn ${activeTab === 'analysis' ? 'active' : ''}`}
          onClick={() => onTabChange('analysis')}
        >
          <BarChartIcon size={15} />
          <span>{t.tabAnalysis}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'devices'}
          className={`subtab-btn ${activeTab === 'devices' ? 'active' : ''}`}
          onClick={() => onTabChange('devices')}
        >
          <BatteryIcon size={15} />
          <span>{t.tabDevicesSync}</span>
        </button>
      </nav>

      {/* =====================================================================
          TAB 1: LIVE TRAINING (Bilateral Force + Mode A Kinematics Only)
          ===================================================================== */}
      {activeTab === 'live' && (
        <>
          <section className={`bento-card ${isModeB ? 'span-12' : 'span-7'}`}>
            <div className="card-kicker-row" style={{ flexWrap: 'wrap' }}>
              <span className="card-kicker">{t.bilateralForceHeading}</span>
              <span className={`zone-hint-pill ${primaryZone === 'A' ? 'zone-a' : 'zone-b'}`}>
                {t.primaryZonePrefix}: {primaryZone === 'A' ? t.zoneAPull : t.zoneBPush}
              </span>
            </div>

            <div className="metric-grid-3">
              <div className="stat-tile">
                <span className="stat-lbl">{t.leftForce}</span>
                <span className="stat-val" style={{ color: '#38BDF8' }}>
                  {fL.toFixed(1)}{' '}
                  <span style={{ fontSize: '13px', fontWeight: 600 }}>N</span>
                </span>
              </div>

              <div className="stat-tile">
                <span className="stat-lbl">{t.rightForce}</span>
                <span className="stat-val" style={{ color: '#FB923C' }}>
                  {fR.toFixed(1)}{' '}
                  <span style={{ fontSize: '13px', fontWeight: 600 }}>N</span>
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
                  padding: '10px 14px',
                  borderRadius: '12px',
                  background: 'var(--accent-rose-soft)',
                  border: '1px solid var(--accent-rose-border)',
                  color: '#FECDD3',
                  fontSize: '12px',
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

            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              <div
                className="tabular"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '12px',
                  fontWeight: 700,
                }}
              >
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

            {/* Collapsible Accordion: Zone A / B Palmar Distribution + Total Load */}
            <button
              type="button"
              className="accordion-toggle"
              aria-expanded={showAdvDist}
              onClick={() => setShowAdvDist((prev) => !prev)}
            >
              <span>{showAdvDist ? t.collapseAdvDist : t.expandAdvDist}</span>
              <span className={`accordion-chevron ${showAdvDist ? 'open' : ''}`}>
                <ChevronDownIcon size={16} />
              </span>
            </button>

            {showAdvDist && (
              <div className="accordion-panel">
                <div
                  className="tabular"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ color: 'var(--text-muted)', fontWeight: 700 }}>
                    {t.totalForceLabel}
                  </span>
                  <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {totalF.toFixed(1)} N
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  <div
                    className="tabular"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      fontWeight: 600,
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span style={{ color: '#4ADE80' }}>
                      {t.zoneAPull}: {zoneAPullPct}%
                    </span>
                    <span style={{ color: '#A5B4FC' }}>
                      {t.zoneBPush}: {zoneBPushPct}%
                    </span>
                  </div>
                  <div className="zone-bar-track">
                    <div
                      style={{
                        width: `${zoneAPullPct}%`,
                        background: '#22C55E',
                        transition: 'width 150ms ease-out',
                      }}
                    />
                    <div
                      style={{
                        width: `${zoneBPushPct}%`,
                        background: '#818CF8',
                        transition: 'width 150ms ease-out',
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {isModeB && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 12px',
                  borderRadius: '12px',
                  background: 'var(--accent-violet-soft)',
                  border: '1px solid var(--accent-violet-border)',
                  fontSize: '12px',
                  color: '#DDD6FE',
                  lineHeight: 1.45,
                }}
              >
                <ShieldCheckIcon size={16} />
                <span>{t.modeBNotice}</span>
              </div>
            )}
          </section>

          {/* Mode A Kinematics Card (Strictly Hidden in Mode B) */}
          {!isModeB && (
            <section className="bento-card span-5">
              <div className="card-kicker-row">
                <span className="card-kicker">{t.modeAKinematicsHeading}</span>
                <span
                  className="mono"
                  style={{ fontSize: '11.5px', color: '#7DD3FC', fontWeight: 700, whiteSpace: 'nowrap' }}
                >
                  VL53L1X · k={effPulleyK}
                </span>
              </div>

              <div className="kinematics-split">
                <div className="stack-column-box">
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      color: 'var(--text-muted)',
                      textAlign: 'center',
                    }}
                  >
                    {t.stackColumnLabel}
                  </span>
                  <div className="stack-track">
                    <div className="stack-fill" style={{ height: `${heightPct}%` }} />
                  </div>
                  <span className="display-num" style={{ fontSize: '20px', fontWeight: 800, color: '#7DD3FC' }}>
                    {heightMm} <span style={{ fontSize: '12px', fontWeight: 600 }}>mm</span>
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', justifyContent: 'center' }}>
                  <div className={`stat-tile ${brakeActive ? 'brake' : ''}`}>
                    <span className="stat-lbl">{t.vHandleLabel}</span>
                    <span
                      className="stat-val"
                      style={{ color: brakeActive ? '#FDBA74' : 'var(--text-primary)' }}
                    >
                      {velHandleMs.toFixed(2)}{' '}
                      <span style={{ fontSize: '13px', fontWeight: 600 }}>m/s</span>
                    </span>
                  </div>

                  {brakeActive && (
                    <div
                      style={{
                        padding: '10px 12px',
                        borderRadius: '11px',
                        background: 'var(--accent-orange-soft)',
                        border: '1px solid var(--accent-orange-border)',
                        color: '#FED7AA',
                        fontSize: '12px',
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
                </div>
              </div>

              {/* Collapsible Accordion: P_rel (L/R) + Eccentric Brake Rep Breakdown */}
              <button
                type="button"
                className="accordion-toggle"
                aria-expanded={showAdvKinematics}
                onClick={() => setShowAdvKinematics((prev) => !prev)}
              >
                <span>{showAdvKinematics ? t.collapseAdvKinematics : t.expandAdvKinematics}</span>
                <span className={`accordion-chevron ${showAdvKinematics ? 'open' : ''}`}>
                  <ChevronDownIcon size={16} />
                </span>
              </button>

              {showAdvKinematics && (
                <div className="accordion-panel">
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div className="stat-tile" style={{ background: 'var(--surface-primary)' }}>
                      <span className="stat-lbl">{t.pRelLabel}</span>
                      <span className="display-num" style={{ fontSize: '20px', fontWeight: 800, color: '#7DD3FC' }}>
                        {pRelLeft} / {pRelRight}
                      </span>
                    </div>
                    <div className="stat-tile" style={{ background: 'var(--surface-primary)' }}>
                      <span className="stat-lbl">{t.peakPrelLabel}</span>
                      <span className="display-num" style={{ fontSize: '20px', fontWeight: 800, color: '#4ADE80' }}>
                        {selectedSet.peakPrelIndex}
                      </span>
                    </div>
                  </div>

                  <div
                    className="tabular"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <span>{t.tLeadThresholdLabel}</span>
                    <strong style={{ color: 'var(--text-primary)' }}>{tLeadSec.toFixed(2)} s</strong>
                  </div>

                  <div
                    className="tabular"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                      fontSize: '12px',
                      paddingTop: '8px',
                      borderTop: '1px solid var(--border-subtle)',
                    }}
                  >
                    <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                      {t.brakeBreakdownLabel}
                    </span>
                    <span
                      style={{
                        fontWeight: 800,
                        color: selectedSet.brakeCueCount > 0 ? '#FDBA74' : '#4ADE80',
                      }}
                    >
                      {selectedSet.brakeCueCount > 0
                        ? `${selectedSet.brakeCueCount} (${selectedSet.brakeCueReps
                            .map((r) => (language === 'zh-Hant' ? `第${r}下` : `${t.repShort} ${r}`))
                            .join(', ')})`
                        : t.noBrakeEvents}
                    </span>
                  </div>
                </div>
              )}
            </section>
          )}
        </>
      )}

      {/* =====================================================================
          TAB 2: DATA ANALYSIS (Full-Width Vertically Stacked Charts)
          ===================================================================== */}
      {activeTab === 'analysis' && (
        <>
          <section className="bento-card span-12">
            <div className="card-kicker-row">
              <span className="card-kicker">
                {language === 'zh-Hant'
                  ? `第 ${selectedSet.setNumber} 組 · ${t.perRepForceHeading}`
                  : `Set #${selectedSet.setNumber} · ${t.perRepForceHeading}`}
              </span>
              <span className={`mode-chip ${selectedIsModeB ? 'mode-b' : 'mode-a'}`}>
                {language === 'zh-Hant' ? `模式 ${selectedSet.mode}` : `Mode ${selectedSet.mode}`}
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
                <span
                  className="stat-val"
                  style={{ color: selectedSet.executionScorePct >= 90 ? '#4ADE80' : '#FDBA74' }}
                >
                  {selectedSet.executionScorePct}%
                </span>
              </div>
              <div className="stat-tile">
                <span className="stat-lbl">{t.tutLabel}</span>
                <span className="stat-val">{selectedSet.tutSec.toFixed(1)}s</span>
              </div>
              <div className="stat-tile">
                <span className="stat-lbl">{t.avgAsiLabel}</span>
                <span
                  className="stat-val"
                  style={{ color: selectedSet.avgAsiPct > 15 ? '#FDA4AF' : '#4ADE80' }}
                >
                  {selectedSet.avgAsiPct.toFixed(1)}%
                </span>
              </div>
            </div>

            <RepForceChart reps={selectedSet.reps} mode={selectedSet.mode} language={language} />

            {!selectedIsModeB && (
              <div
                className="tabular"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                  fontSize: '12px',
                  color: 'var(--text-muted)',
                }}
              >
                <span>
                  {t.brakeCuesLabel}:{' '}
                  <strong style={{ color: selectedSet.brakeCueCount > 0 ? '#FDBA74' : '#4ADE80' }}>
                    {selectedSet.brakeCueCount}
                  </strong>
                  {selectedSet.brakeCueReps.length > 0
                    ? ` (${selectedSet.brakeCueReps
                        .map((r) => (language === 'zh-Hant' ? `第${r}下` : `${t.repShort} ${r}`))
                        .join(', ')})`
                    : ''}
                </span>
                <span>
                  {t.peakPrelLabel}: <strong style={{ color: '#7DD3FC' }}>{selectedSet.peakPrelIndex}</strong>
                </span>
              </div>
            )}
          </section>

          <section className="bento-card span-12">
            <div className="card-kicker-row">
              <span className="card-kicker">{t.asiTrendHeading}</span>
              <span style={{ fontSize: '12px', color: '#FDA4AF', fontWeight: 700, whiteSpace: 'nowrap' }}>
                {t.limit15Text}
              </span>
            </div>
            <AsiTrendChart history={workoutHistory} language={language} />
          </section>
        </>
      )}

      {/* =====================================================================
          TAB 3: DEVICES & FLASH SYNC (Node Batteries + 10-Set Offline Cache)
          ===================================================================== */}
      {activeTab === 'devices' && (
        <>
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
                    onClick={() => setSelectedSetId(item.id)}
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
        </>
      )}

      {/* PDF Export Preview Modal */}
      <PdfExportModal store={store} open={pdfModalOpen} onClose={() => setPdfModalOpen(false)} />
    </div>
  );
}
