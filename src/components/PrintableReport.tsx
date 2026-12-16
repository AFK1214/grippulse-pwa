import { BIOMECHANICS } from '../ble/gattCodec';
import {
  formatShortDate,
  translateExercise,
  TRANSLATIONS,
} from '../i18n/translations';
import type { WorkoutStore } from '../store/useWorkoutStore';
import { buildPdfFilename } from '../utils/pdfExport';

interface PrintableReportProps {
  store: WorkoutStore;
}

export function PrintableReport({ store }: PrintableReportProps) {
  const { language, selectedSet, workoutHistory, latestFrame, bufferedFlashCount } = store;
  const t = TRANSLATIONS[language];
  const isModeB = selectedSet.mode === 'B';
  const filename = buildPdfFilename(selectedSet, language);

  const ratingLabel =
    selectedSet.executionScorePct >= 90
      ? t.pdfRatingExcellent
      : selectedSet.executionScorePct >= 70
      ? t.pdfRatingGood
      : t.pdfRatingFocus;

  const generatedTimestamp = new Date(selectedSet.dateIso).toLocaleString(
    language === 'zh-Hant' ? 'zh-HK' : 'en-US',
    {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }
  );

  // Light-theme Per-Rep Force SVG geometry
  const reps = selectedSet.reps;
  const barWTotal = 360;
  const barHTotal = 166;
  const bPadL = 32;
  const bPadR = 10;
  const bPadT = 22;
  const bPadB = 22;
  const bPlotW = barWTotal - bPadL - bPadR;
  const bPlotH = barHTotal - bPadT - bPadB;
  const maxForce = Math.max(
    120,
    ...reps.flatMap((r) => [r.avgLeftN, r.avgRightN, r.peakLeftN, r.peakRightN])
  );
  const yForceMax = Math.ceil(maxForce / 40) * 40;
  const yForceTicks = [0, Math.round(yForceMax * 0.5), yForceMax];
  const groupW = reps.length > 0 ? bPlotW / reps.length : bPlotW;
  const singleBarW = Math.max(3.5, Math.min(11, groupW * 0.34));
  const barGap = Math.max(1.5, Math.min(3.5, groupW * 0.08));

  // Light-theme 4-Week ASI Trend SVG geometry
  const orderedHistory = [...workoutHistory].slice(0, 10).reverse();
  const trendW = 280;
  const trendH = 166;
  const tPadL = 32;
  const tPadR = 14;
  const tPadT = 18;
  const tPadB = 22;
  const tPlotW = trendW - tPadL - tPadR;
  const tPlotH = trendH - tPadT - tPadB;
  const maxAsi = Math.max(22, ...orderedHistory.map((s) => s.avgAsiPct + 3));
  const yAsiMax = Math.ceil(maxAsi / 5) * 5;
  const trendPoints = orderedHistory.map((s, idx) => {
    const x =
      orderedHistory.length === 1
        ? tPadL + tPlotW / 2
        : tPadL + (idx / (orderedHistory.length - 1)) * tPlotW;
    const y = tPadT + tPlotH - (s.avgAsiPct / yAsiMax) * tPlotH;
    return { x, y, item: s };
  });
  const trendLinePath = trendPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const limitY = tPadT + tPlotH - (BIOMECHANICS.ASI_THRESHOLD_PCT / yAsiMax) * tPlotH;

  // Node batteries snapshot (Mode-honest for the selected report)
  const hostBat = isModeB
    ? 255
    : latestFrame && latestFrame.mode === 'A'
    ? latestFrame.batHostPct
    : 92;
  const leftBat = latestFrame ? latestFrame.batLeftPct : 84;
  const rightBat = latestFrame ? latestFrame.batRightPct : 77;
  const recentFive = workoutHistory.slice(0, 5);

  return (
    <article className="print-report-root" aria-label={t.printTitle}>
      {/* Top Executive Masthead */}
      <header className="pdf-masthead">
        <div className="pdf-masthead-left">
          <div className="pdf-brand-row">
            <svg
              width="28"
              height="28"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              style={{ flexShrink: 0 }}
            >
              <rect width="32" height="32" rx="8" fill="#0F172A" />
              <circle cx="16" cy="16" r="10" stroke="#10B981" strokeWidth="2.4" strokeOpacity="0.45" />
              <path
                d="M7.5 16.5h4l2.2-6 3.6 11 2.6-7 2 2h2.6"
                stroke="#38BDF8"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div>
              <h1 className="pdf-title">{t.printTitle}</h1>
              <div className="pdf-subtitle">
                {t.pdfReportSubtitle} · {t.printSub}
              </div>
            </div>
          </div>
        </div>

        <div className="pdf-masthead-right">
          <div className="pdf-mode-badge">
            {isModeB
              ? t.modeBPinless
              : `${t.modeAPinlessNo} · ${t.modeACable} (k=${selectedSet.pulleyK})`}
          </div>
          <div className="pdf-meta-line">
            <span>{t.pdfGeneratedAt}: </span>
            <strong>{generatedTimestamp}</strong>
          </div>
          <div className="pdf-meta-line mono">
            <span>{t.pdfFilenameLabel}: </span>
            <strong>{filename}.pdf</strong>
          </div>
        </div>
      </header>

      {/* 4-Card KPI Executive Grid */}
      <section className="pdf-kpi-grid">
        <div className="pdf-kpi-card">
          <span className="pdf-kpi-lbl">{t.scoreLabel}</span>
          <span
            className="pdf-kpi-val"
            style={{ color: selectedSet.executionScorePct >= 90 ? '#059669' : '#D97706' }}
          >
            {selectedSet.executionScorePct}%
          </span>
          <span className="pdf-kpi-sub">{ratingLabel}</span>
        </div>

        <div className="pdf-kpi-card">
          <span className="pdf-kpi-lbl">{t.avgAsiLabel}</span>
          <span
            className="pdf-kpi-val"
            style={{
              color: selectedSet.avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT ? '#DC2626' : '#059669',
            }}
          >
            {selectedSet.avgAsiPct.toFixed(1)}%
          </span>
          <span className="pdf-kpi-sub">{t.limit15Text}</span>
        </div>

        <div className="pdf-kpi-card">
          <span className="pdf-kpi-lbl">
            {translateExercise(selectedSet.exerciseName, language)}
          </span>
          <span className="pdf-kpi-val">
            {selectedSet.repsCompleted} {t.repsUnit}
          </span>
          <span className="pdf-kpi-sub">
            {t.tutLabel}: {selectedSet.tutSec.toFixed(1)}s ·{' '}
            {language === 'zh-Hant' ? `第 ${selectedSet.setNumber} 組` : `Set #${selectedSet.setNumber}`}
          </span>
        </div>

        <div className="pdf-kpi-card">
          {!isModeB ? (
            <>
              <span className="pdf-kpi-lbl">{t.brakeCuesLabel}</span>
              <span
                className="pdf-kpi-val"
                style={{ color: selectedSet.brakeCueCount > 0 ? '#D97706' : '#059669' }}
              >
                {selectedSet.brakeCueCount}
              </span>
              <span className="pdf-kpi-sub">
                {t.peakPrelLabel}: {selectedSet.peakPrelIndex}
              </span>
            </>
          ) : (
            <>
              <span className="pdf-kpi-lbl">{t.pdfPeakLR}</span>
              <span className="pdf-kpi-val" style={{ fontSize: '15px' }}>
                {selectedSet.peakLeftN.toFixed(0)} / {selectedSet.peakRightN.toFixed(0)} N
              </span>
              <span className="pdf-kpi-sub">{t.modeBPinless}</span>
            </>
          )}
        </div>
      </section>

      {/* 2-Column Side-by-Side Light Vector Charts */}
      <section className="pdf-charts-row">
        <div className="pdf-panel">
          <div className="pdf-panel-head">
            <span className="pdf-panel-title">
              {language === 'zh-Hant'
                ? `第 ${selectedSet.setNumber} 組 · ${t.perRepForceHeading}`
                : `Set #${selectedSet.setNumber} · ${t.perRepForceHeading}`}
            </span>
            <div className="pdf-legend">
              <span>
                <i style={{ background: '#0284C7' }} />
                {t.chartLeftLegend}
              </span>
              <span>
                <i style={{ background: '#D97706' }} />
                {t.chartRightLegend}
              </span>
              <span>
                <i style={{ background: '#DC2626' }} />
                {t.chartAsiOverLegend}
              </span>
            </div>
          </div>

          {reps.length > 0 ? (
            <svg viewBox={`0 0 ${barWTotal} ${barHTotal}`} className="pdf-svg-chart">
              {yForceTicks.map((tick) => {
                const y = bPadT + bPlotH - (tick / yForceMax) * bPlotH;
                return (
                  <g key={tick}>
                    <line
                      x1={bPadL}
                      y1={y}
                      x2={barWTotal - bPadR}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                      strokeDasharray={tick === 0 ? undefined : '3 3'}
                    />
                    <text x={bPadL - 5} y={y + 3} textAnchor="end" fontSize="8.5" fill="#475569">
                      {tick}
                    </text>
                  </g>
                );
              })}

              {reps.map((rep, idx) => {
                const cx = bPadL + idx * groupW + groupW / 2;
                const leftH = (rep.avgLeftN / yForceMax) * bPlotH;
                const rightH = (rep.avgRightN / yForceMax) * bPlotH;
                const leftX = cx - barGap / 2 - singleBarW;
                const rightX = cx + barGap / 2;
                const leftY = bPadT + bPlotH - leftH;
                const rightY = bPadT + bPlotH - rightH;

                return (
                  <g key={rep.repNumber}>
                    {rep.exceededAsi && (
                      <rect
                        x={cx - groupW * 0.44}
                        y={bPadT - 2}
                        width={groupW * 0.88}
                        height={bPlotH + 2}
                        rx="3"
                        fill="#FEE2E2"
                        stroke="#FCA5A5"
                        strokeWidth="0.7"
                      />
                    )}
                    <rect
                      x={leftX}
                      y={leftY}
                      width={singleBarW}
                      height={Math.max(2, leftH)}
                      rx="1.5"
                      fill="#0284C7"
                    />
                    <rect
                      x={rightX}
                      y={rightY}
                      width={singleBarW}
                      height={Math.max(2, rightH)}
                      rx="1.5"
                      fill={rep.exceededAsi ? '#DC2626' : '#D97706'}
                    />
                    {rep.exceededAsi && (
                      <text x={cx} y={bPadT - 6} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#DC2626">
                        !
                      </text>
                    )}
                    {!isModeB && rep.brakeCueTriggered && (
                      <text
                        x={cx}
                        y={Math.min(leftY, rightY) - 3}
                        textAnchor="middle"
                        fontSize="8"
                        fontWeight="800"
                        fill="#B45309"
                      >
                        ⚠
                      </text>
                    )}
                    <text
                      x={cx}
                      y={barHTotal - 6}
                      textAnchor="middle"
                      fontSize="8"
                      fontWeight={rep.exceededAsi ? '700' : '500'}
                      fill={rep.exceededAsi ? '#DC2626' : '#475569'}
                    >
                      {rep.repNumber}
                    </text>
                  </g>
                );
              })}
            </svg>
          ) : (
            <div className="pdf-empty">{t.chartNoReps}</div>
          )}
        </div>

        <div className="pdf-panel">
          <div className="pdf-panel-head">
            <span className="pdf-panel-title">{t.asiTrendHeading}</span>
            <span style={{ fontSize: '9px', fontWeight: 700, color: '#DC2626' }}>{t.limit15Text}</span>
          </div>

          <svg viewBox={`0 0 ${trendW} ${trendH}`} className="pdf-svg-chart">
            {[0, 10, 20].map((tick) => {
              if (tick > yAsiMax) return null;
              const y = tPadT + tPlotH - (tick / yAsiMax) * tPlotH;
              return (
                <g key={tick}>
                  <line x1={tPadL} y1={y} x2={trendW - tPadR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                  <text x={tPadL - 5} y={y + 3} textAnchor="end" fontSize="8.5" fill="#475569">
                    {tick}%
                  </text>
                </g>
              );
            })}

            <line
              x1={tPadL}
              y1={limitY}
              x2={trendW - tPadR}
              y2={limitY}
              stroke="#DC2626"
              strokeWidth="1.2"
              strokeDasharray="4 3"
            />
            <rect x={trendW - tPadR - 50} y={limitY - 12} width="48" height="11" rx="3" fill="#FFFFFF" />
            <text x={trendW - tPadR - 3} y={limitY - 3.5} textAnchor="end" fontSize="7.5" fontWeight="700" fill="#DC2626">
              {t.limit15Text}
            </text>

            {trendPoints.length > 1 && (
              <path d={trendLinePath} fill="none" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
            )}

            {trendPoints.map((pt, idx) => {
              const over = pt.item.avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT;
              return (
                <g key={pt.item.id}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="3.2"
                    fill={over ? '#DC2626' : '#059669'}
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                  />
                  {(idx === 0 || idx === trendPoints.length - 1) && (
                    <text x={pt.x} y={trendH - 6} textAnchor="middle" fontSize="8" fill="#475569">
                      {idx === trendPoints.length - 1
                        ? t.chartNow
                        : formatShortDate(pt.item.dateIso, pt.item.displayDate, language)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* Clean Zebra-Striped Per-Rep Data Table */}
      {reps.length > 0 && (
        <section className="pdf-panel">
          <div className="pdf-panel-head" style={{ marginBottom: '6px' }}>
            <span className="pdf-panel-title">
              {language === 'zh-Hant'
                ? `第 ${selectedSet.setNumber} 組 · ${t.printPerRepTitle}`
                : `Set #${selectedSet.setNumber} · ${t.printPerRepTitle}`}
            </span>
          </div>
          <table className="pdf-table">
            <thead>
              <tr>
                <th>{t.colRep}</th>
                <th>{t.colLeftN}</th>
                <th>{t.colRightN}</th>
                <th>{t.pdfPeakLR}</th>
                <th>{t.colAvgAsi}</th>
                {!isModeB && <th>{t.colEccSec}</th>}
                {!isModeB && <th>{t.colBrake}</th>}
                <th>{t.pdfStatusCol}</th>
              </tr>
            </thead>
            <tbody>
              {reps.map((r) => (
                <tr key={r.repNumber}>
                  <td className="mono">#{r.repNumber}</td>
                  <td>{r.avgLeftN.toFixed(1)}</td>
                  <td>{r.avgRightN.toFixed(1)}</td>
                  <td>
                    {r.peakLeftN.toFixed(0)} / {r.peakRightN.toFixed(0)}
                  </td>
                  <td
                    style={{
                      fontWeight: 700,
                      color: r.exceededAsi ? '#DC2626' : '#059669',
                    }}
                  >
                    {r.avgAsiPct > 0 ? `+${r.avgAsiPct.toFixed(1)}%` : `${r.avgAsiPct.toFixed(1)}%`}
                  </td>
                  {!isModeB && <td>{r.eccentricDurationSec.toFixed(1)}</td>}
                  {!isModeB && (
                    <td style={{ color: r.brakeCueTriggered ? '#B45309' : '#64748B', fontWeight: r.brakeCueTriggered ? 700 : 400 }}>
                      {r.brakeCueTriggered ? t.yes : '—'}
                    </td>
                  )}
                  <td>
                    <span
                      className={`pdf-status-tag ${
                        r.exceededAsi ? 'asym' : !isModeB && r.brakeCueTriggered ? 'brake' : 'ok'
                      }`}
                    >
                      {r.exceededAsi
                        ? t.pdfStatusAsym
                        : !isModeB && r.brakeCueTriggered
                        ? t.pdfStatusBrake
                        : t.pdfStatusOk}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Bottom 2-Column Hardware Snapshot & Recent 5 Sessions */}
      <section className="pdf-bottom-row">
        <div className="pdf-panel">
          <div className="pdf-panel-head" style={{ marginBottom: '6px' }}>
            <span className="pdf-panel-title">{t.pdfHardwareSnapshot}</span>
          </div>
          <div className="pdf-kv-list">
            <div className="pdf-kv">
              <span>{t.node1Pin}</span>
              <strong>{hostBat === 255 ? t.absentShort : `${hostBat}%`}</strong>
            </div>
            <div className="pdf-kv">
              <span>{t.node2LeftGlove}</span>
              <strong>{leftBat}%</strong>
            </div>
            <div className="pdf-kv">
              <span>{t.node3RightGlove}</span>
              <strong>{rightBat}%</strong>
            </div>
            <div className="pdf-kv">
              <span>Flash Cache</span>
              <strong>{bufferedFlashCount}/10 {t.bufferedSuffix}</strong>
            </div>
          </div>
        </div>

        <div className="pdf-panel">
          <div className="pdf-panel-head" style={{ marginBottom: '6px' }}>
            <span className="pdf-panel-title">{t.pdfRecentSetsTitle}</span>
          </div>
          <table className="pdf-table pdf-table-compact">
            <tbody>
              {recentFive.map((item) => (
                <tr key={item.id}>
                  <td>{formatShortDate(item.dateIso, item.displayDate, language)}</td>
                  <td>{translateExercise(item.exerciseName, language)}</td>
                  <td>
                    {language === 'zh-Hant' ? `模式 ${item.mode}` : `Mode ${item.mode}`} · {item.repsCompleted} {t.repsUnit}
                  </td>
                  <td>{item.syncSource === 'FLASH_SYNC' ? t.syncFlashBadge : t.syncLiveBadge}</td>
                  <td
                    style={{
                      textAlign: 'right',
                      fontWeight: 700,
                      color: item.avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT ? '#DC2626' : '#059669',
                    }}
                  >
                    {item.avgAsiPct.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Footer Disclaimer */}
      <footer className="pdf-footer">
        <span>{t.pdfDisclaimer}</span>
      </footer>
    </article>
  );
}
