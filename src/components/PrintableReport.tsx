import { memo, useEffect, useState } from 'react';
import { BIOMECHANICS } from '../ble/gattCodec';
import {
  formatShortDate,
  translateExercise,
  TRANSLATIONS,
} from '../i18n/translations';
import type { Language, SetSummary } from '../types/telemetry';
import {
  buildExerciseBreakdown,
  buildPdfReportFilename,
  filterSetsForPdfReport,
  getDateWindowBounds,
  getSetAverageForces,
  toLocalDateKey,
  type PdfExerciseAggregate,
  type PdfReportConfig,
} from '../utils/pdfExport';

const MIN_REPORT_SET_REPS = 4;
const PDF_SHORT_FILTER_EVENT = 'grippulse:pdf-short-filter';

interface PrintableReportProps {
  language: Language;
  selectedSet: SetSummary;
  workoutHistory: SetSummary[];
  reportConfig: PdfReportConfig;
  hostBat: number;
  leftBat: number;
  rightBat: number;
  bufferedFlashCount: number;
}

function BrandBadgeSvg() {
  return (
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
  );
}

function shortenAxisLabel(raw: string, maxLen = 8): string {
  const clean = raw.replace(/\s*\(.*?\)\s*/g, '').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1)}…`;
}

interface TrendPoint {
  key: string;
  x: number;
  y: number;
  avgAsiPct: number;
  setCount: number;
  axisLabel: string;
  axisAnchor: 'start' | 'middle' | 'end';
  showAxisLabel: boolean;
}

interface TrendChartModel {
  points: TrendPoint[];
  linePath: string;
  yAsiMax: number;
  limitY: number;
  isDailyAggregated: boolean;
}

function dateKeyToLocalMiddayMs(dateKey: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return Date.now();
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0).getTime();
}

function buildTrendChartModel(
  sets: SetSummary[],
  language: Language,
  trendW: number,
  trendH: number,
  padL: number,
  padR: number,
  padT: number,
  padB: number
): TrendChartModel {
  const plotW = trendW - padL - padR;
  const plotH = trendH - padT - padB;
  const sorted = sets.toSorted((a, b) => Date.parse(a.dateIso) - Date.parse(b.dateIso));

  const dayMap = new Map<
    string,
    { dateKey: string; displayDate: string; dateIso: string; sumAsi: number; count: number }
  >();
  for (const s of sorted) {
    const key = toLocalDateKey(s.dateIso);
    const existing = dayMap.get(key);
    if (existing) {
      existing.sumAsi += s.avgAsiPct;
      existing.count += 1;
    } else {
      dayMap.set(key, {
        dateKey: key,
        displayDate: s.displayDate,
        dateIso: s.dateIso,
        sumAsi: s.avgAsiPct,
        count: 1,
      });
    }
  }

  const dayBuckets = Array.from(dayMap.values()).toSorted(
    (a, b) => dateKeyToLocalMiddayMs(a.dateKey) - dateKeyToLocalMiddayMs(b.dateKey)
  );

  let rawPoints: Array<{
    key: string;
    x: number;
    avgAsiPct: number;
    setCount: number;
    axisLabel: string;
  }> = [];
  let isDailyAggregated = false;

  if (dayBuckets.length >= 2) {
    isDailyAggregated = dayBuckets.some((b) => b.count > 1);
    const dayMsList = dayBuckets.map((b) => dateKeyToLocalMiddayMs(b.dateKey));
    const minDayMs = dayMsList[0];
    const maxDayMs = dayMsList[dayMsList.length - 1];
    const spanMs = Math.max(1, maxDayMs - minDayMs);

    rawPoints = dayBuckets.map((b, idx) => ({
      key: b.dateKey,
      x: padL + ((dayMsList[idx] - minDayMs) / spanMs) * plotW,
      avgAsiPct: Math.round((b.sumAsi / b.count) * 10) / 10,
      setCount: b.count,
      axisLabel: formatShortDate(`${b.dateKey}T12:00:00`, b.displayDate, language),
    }));
  } else if (sorted.length > 1) {
    const timestamps = sorted.map((s) => Date.parse(s.dateIso));
    const validTs = timestamps.every((ts) => !Number.isNaN(ts));
    const minTs = validTs ? Math.min(...timestamps) : 0;
    const maxTs = validTs ? Math.max(...timestamps) : 0;
    const spanTs = maxTs - minTs;

    rawPoints = sorted.map((s, idx) => {
      const dt = new Date(s.dateIso);
      const timeLabel = Number.isNaN(dt.getTime())
        ? `#${s.setNumber}`
        : dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      const x =
        spanTs > 0 && validTs
          ? padL + ((timestamps[idx] - minTs) / spanTs) * plotW
          : padL + (idx / (sorted.length - 1)) * plotW;
      return {
        key: s.id,
        x,
        avgAsiPct: s.avgAsiPct,
        setCount: 1,
        axisLabel: spanTs > 60_000 ? timeLabel : `#${s.setNumber}`,
      };
    });
  } else if (sorted.length === 1) {
    const single = sorted[0];
    rawPoints = [
      {
        key: single.id,
        x: padL + plotW / 2,
        avgAsiPct: single.avgAsiPct,
        setCount: 1,
        axisLabel: formatShortDate(single.dateIso, single.displayDate, language),
      },
    ];
  }

  const maxAsi = Math.max(22, ...rawPoints.map((p) => p.avgAsiPct + 3));
  const yAsiMax = Math.ceil(maxAsi / 5) * 5;
  const limitY = padT + plotH - (BIOMECHANICS.ASI_THRESHOLD_PCT / yAsiMax) * plotH;

  let midIdx = -1;
  if (rawPoints.length >= 3) {
    const midX = (rawPoints[0].x + rawPoints[rawPoints.length - 1].x) / 2;
    let bestDist = Infinity;
    for (let i = 1; i < rawPoints.length - 1; i += 1) {
      const pt = rawPoints[i];
      if (
        pt.x - rawPoints[0].x >= 52 &&
        rawPoints[rawPoints.length - 1].x - pt.x >= 52
      ) {
        const d = Math.abs(pt.x - midX);
        if (d < bestDist) {
          bestDist = d;
          midIdx = i;
        }
      }
    }
  }

  const points: TrendPoint[] = rawPoints.map((p, idx) => {
    const y = padT + plotH - (p.avgAsiPct / yAsiMax) * plotH;
    const isFirst = idx === 0;
    const isLast = idx === rawPoints.length - 1;
    const isMid = idx === midIdx;
    const axisAnchor: 'start' | 'middle' | 'end' =
      rawPoints.length === 1 ? 'middle' : isFirst ? 'start' : isLast ? 'end' : 'middle';
    return {
      key: p.key,
      x: p.x,
      y,
      avgAsiPct: p.avgAsiPct,
      setCount: p.setCount,
      axisLabel: p.axisLabel,
      axisAnchor,
      showAxisLabel: isFirst || isLast || isMid,
    };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  return { points, linePath, yAsiMax, limitY, isDailyAggregated };
}

interface DiagnosisSummary {
  tone: 'ok' | 'brake' | 'asym';
  text: string;
}

function buildPeriodDiagnosis(
  breakdown: PdfExerciseAggregate[],
  language: Language
): DiagnosisSummary {
  const asymExercises = breakdown
    .filter((ex) => ex.avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT)
    .toSorted((a, b) => b.avgAsiPct - a.avgAsiPct);
  const brakeExercises = breakdown
    .filter((ex) => ex.mode !== 'B' && ex.brakeCueCount > 0)
    .toSorted((a, b) => b.brakeCueCount - a.brakeCueCount);

  if (asymExercises.length === 0 && brakeExercises.length === 0) {
    return {
      tone: 'ok',
      text:
        language === 'zh-Hant'
          ? '全期間各動作左右發力均維持於 15% 平衡閾值內，且無離心剎車警示，整體動作控制穩定。'
          : 'All exercises stayed within the 15% bilateral balance limit with zero eccentric brake cues — consistent control throughout.',
    };
  }

  const parts: string[] = [];
  if (asymExercises.length > 0) {
    const items = asymExercises
      .slice(0, 3)
      .map((ex) => {
        const side =
          language === 'zh-Hant'
            ? ex.avgRightN > ex.avgLeftN
              ? '右側偏強'
              : ex.avgLeftN > ex.avgRightN
              ? '左側偏強'
              : '雙側波動偏大'
            : ex.avgRightN > ex.avgLeftN
            ? 'right-dominant'
            : ex.avgLeftN > ex.avgRightN
            ? 'left-dominant'
            : 'bilateral variance';
        return `${translateExercise(ex.exerciseName, language)}（${ex.avgAsiPct.toFixed(1)}%，${side}）`;
      })
      .join(language === 'zh-Hant' ? '、' : ', ');
    parts.push(
      language === 'zh-Hant'
        ? `左右失衡警示：${items}（平均 ASI > 15%），建議加強較弱側發力控制`
        : `Asymmetry alert: ${items} (>15% ASI) — focus on driving the weaker side`
    );
  }

  if (brakeExercises.length > 0) {
    const items = brakeExercises
      .slice(0, 3)
      .map((ex) =>
        language === 'zh-Hant'
          ? `${translateExercise(ex.exerciseName, language)}（${ex.brakeCueCount} 次）`
          : `${translateExercise(ex.exerciseName, language)} (${ex.brakeCueCount})`
      )
      .join(language === 'zh-Hant' ? '、' : ', ');
    parts.push(
      language === 'zh-Hant'
        ? `離心剎車警示：${items}，建議放慢下放速度`
        : `Eccentric brake cues: ${items} — slow the lowering phase`
    );
  }

  return {
    tone: asymExercises.length > 0 ? 'asym' : 'brake',
    text: `${parts.join(language === 'zh-Hant' ? '；' : '; ')}${language === 'zh-Hant' ? '。' : '.'}`,
  };
}

function buildSingleSetDiagnosis(targetSet: SetSummary, language: Language): DiagnosisSummary {
  const isModeB = targetSet.mode === 'B';
  const forces = getSetAverageForces(targetSet);
  const exName = translateExercise(targetSet.exerciseName, language);
  const hasAsym = targetSet.avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT || targetSet.asiAlertReps.length > 0;
  const hasBrake = !isModeB && targetSet.brakeCueCount > 0;

  if (!hasAsym && !hasBrake) {
    return {
      tone: 'ok',
      text:
        language === 'zh-Hant'
          ? `${exName}全組 ${targetSet.repsCompleted} 下雙側發力均勻（平均 ASI ${targetSet.avgAsiPct.toFixed(1)}%），無離心剎車警示，節奏控制穩定。`
          : `${exName} maintained even bilateral output across all ${targetSet.repsCompleted} reps (avg ASI ${targetSet.avgAsiPct.toFixed(1)}%) with zero brake cues.`,
    };
  }

  const parts: string[] = [];
  if (hasAsym) {
    const side =
      language === 'zh-Hant'
        ? forces.avgRightN > forces.avgLeftN
          ? '右側偏強'
          : forces.avgLeftN > forces.avgRightN
          ? '左側偏強'
          : '雙側波動偏大'
        : forces.avgRightN > forces.avgLeftN
        ? 'right-dominant'
        : forces.avgLeftN > forces.avgRightN
        ? 'left-dominant'
        : 'bilateral variance';
    parts.push(
      language === 'zh-Hant'
        ? `左右失衡警示：${exName}（平均 ${targetSet.avgAsiPct.toFixed(1)}%，${side}），建議強化較弱側發力`
        : `Asymmetry alert: ${exName} (avg ${targetSet.avgAsiPct.toFixed(1)}%, ${side}) — cue weaker-side drive`
    );
  }
  if (hasBrake) {
    parts.push(
      language === 'zh-Hant'
        ? `離心剎車警示：觸發 ${targetSet.brakeCueCount} 次（第 ${targetSet.brakeCueReps.join('、')} 下），建議放慢離心下放`
        : `Eccentric brake cues: ${targetSet.brakeCueCount} triggered (reps ${targetSet.brakeCueReps.join(', ')}) — slow lowering speed`
    );
  }

  return {
    tone: hasAsym ? 'asym' : 'brake',
    text: `${parts.join(language === 'zh-Hant' ? '；' : '; ')}${language === 'zh-Hant' ? '。' : '.'}`,
  };
}

export const PrintableReport = memo(function PrintableReport({
  language,
  selectedSet,
  workoutHistory,
  reportConfig,
  hostBat,
  leftBat,
  rightBat,
  bufferedFlashCount,
}: PrintableReportProps) {
  const t = TRANSLATIONS[language];
  const [excludeShortSets, setExcludeShortSets] = useState(true);

  useEffect(() => {
    const handleFilterEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<boolean>).detail;
      if (typeof detail === 'boolean') {
        setExcludeShortSets(detail);
      }
    };
    window.addEventListener(PDF_SHORT_FILTER_EVENT, handleFilterEvent);
    return () => {
      window.removeEventListener(PDF_SHORT_FILTER_EVENT, handleFilterEvent);
    };
  }, []);
  const rawFilteredSets = filterSetsForPdfReport(workoutHistory, reportConfig, selectedSet);
  const filteredSets =
    reportConfig.timeRange === 'single_set'
      ? rawFilteredSets
      : excludeShortSets
      ? rawFilteredSets.filter((s) => s.repsCompleted >= MIN_REPORT_SET_REPS)
      : rawFilteredSets;
  const excludedShortCount =
    reportConfig.timeRange === 'single_set'
      ? 0
      : rawFilteredSets.length - filteredSets.length;
  const filename = buildPdfReportFilename(reportConfig, filteredSets, selectedSet, language);

  // ============================================================================
  // BRANCH 1: Single-Set Per-Rep Detailed Diagnostic Report (Existing Layout)
  // ============================================================================
  if (reportConfig.timeRange === 'single_set') {
    const targetSet = filteredSets[0] ?? selectedSet;
    const isModeB = targetSet.mode === 'B';

    const ratingLabel =
      targetSet.executionScorePct >= 90
        ? t.pdfRatingExcellent
        : targetSet.executionScorePct >= 70
        ? t.pdfRatingGood
        : t.pdfRatingFocus;

    const generatedTimestamp = new Date(targetSet.dateIso).toLocaleString(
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

    const reps = targetSet.reps;
    const barWTotal = 360;
    const barHTotal = 146;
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

    const historyForTrend = excludeShortSets
      ? workoutHistory.filter((s) => s.repsCompleted >= MIN_REPORT_SET_REPS)
      : workoutHistory;
    const singleExcludedShortCount = workoutHistory.length - historyForTrend.length;

    const trendW = 280;
    const trendH = 146;
    const tPadL = 32;
    const tPadR = 26;
    const tPadT = 18;
    const tPadB = 22;
    const tPlotH = trendH - tPadT - tPadB;
    const singleTrendModel = buildTrendChartModel(
      historyForTrend.slice(0, 12),
      language,
      trendW,
      trendH,
      tPadL,
      tPadR,
      tPadT,
      tPadB
    );
    const singleDiagnosis = buildSingleSetDiagnosis(targetSet, language);
    const peakPrelRep = reps.reduce<typeof reps[number] | null>(
      (best, r) => (!best || r.peakPrelIndex > best.peakPrelIndex ? r : best),
      null
    );

    const recentFive = historyForTrend.slice(0, 5);

    return (
      <article
        className="print-report-root"
        aria-label={t.printTitle}
        data-print-report-range="single_set"
        data-print-report-sets="1"
      >
        <header className="pdf-masthead">
          <div className="pdf-masthead-left">
            <div className="pdf-brand-row">
              <BrandBadgeSvg />
              <div>
                <h1 className="pdf-title">{t.printTitle}</h1>
                <div className="pdf-subtitle">
                  {t.pdfReportSubtitle} · {t.printSub}
                  {excludeShortSets && singleExcludedShortCount > 0 && (
                    <span className="pdf-subtitle-filter">
                      {' · '}
                      {language === 'zh-Hant'
                        ? `趨勢已排除 ${singleExcludedShortCount} 組 <${MIN_REPORT_SET_REPS} 下測試紀錄`
                        : `Trend excludes ${singleExcludedShortCount} short set${singleExcludedShortCount > 1 ? 's' : ''} (<${MIN_REPORT_SET_REPS} reps)`}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="pdf-masthead-right">
            <div className="pdf-mode-badge">
              {isModeB
                ? t.modeBPinless
                : `${t.modeAPinlessNo} · ${t.modeACable} (k=${targetSet.pulleyK})`}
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

        <section className="pdf-kpi-grid">
          <div className="pdf-kpi-card">
            <span className="pdf-kpi-lbl">{t.scoreLabel}</span>
            <span
              className="pdf-kpi-val"
              style={{ color: targetSet.executionScorePct >= 90 ? '#059669' : '#D97706' }}
            >
              {targetSet.executionScorePct}%
            </span>
            <span className="pdf-kpi-sub">{ratingLabel}</span>
          </div>

          <div className="pdf-kpi-card">
            <span className="pdf-kpi-lbl">{t.avgAsiLabel}</span>
            <span
              className="pdf-kpi-val"
              style={{
                color: targetSet.avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT ? '#DC2626' : '#059669',
              }}
            >
              {targetSet.avgAsiPct.toFixed(1)}%
            </span>
            <span className="pdf-kpi-sub">{t.limit15Text}</span>
          </div>

          <div className="pdf-kpi-card">
            <span className="pdf-kpi-lbl">
              {translateExercise(targetSet.exerciseName, language)}
            </span>
            <span className="pdf-kpi-val">
              {targetSet.repsCompleted} {t.repsUnit}
            </span>
            <span className="pdf-kpi-sub">
              {t.tutLabel}: {targetSet.tutSec.toFixed(1)}s ·{' '}
              {language === 'zh-Hant' ? `第 ${targetSet.setNumber} 組` : `Set #${targetSet.setNumber}`}
            </span>
          </div>

          <div className="pdf-kpi-card">
            {!isModeB ? (
              <>
                <span className="pdf-kpi-lbl">{t.brakeCuesLabel}</span>
                <span
                  className="pdf-kpi-val"
                  style={{ color: targetSet.brakeCueCount > 0 ? '#D97706' : '#059669' }}
                >
                  {targetSet.brakeCueCount}
                </span>
                <span className="pdf-kpi-sub">
                  {t.peakPrelLabel}: <strong>{targetSet.peakPrelIndex}</strong>
                  {peakPrelRep && targetSet.peakPrelIndex > 0 && (
                    <span className="pdf-kpi-source">
                      {language === 'zh-Hant'
                        ? `（第 ${peakPrelRep.repNumber} 下）`
                        : ` (Rep #${peakPrelRep.repNumber})`}
                    </span>
                  )}
                </span>
              </>
            ) : (
              <>
                <span className="pdf-kpi-lbl">{t.pdfPeakLR}</span>
                <span className="pdf-kpi-val" style={{ fontSize: '15px' }}>
                  {targetSet.peakLeftN.toFixed(0)} / {targetSet.peakRightN.toFixed(0)} N
                </span>
                <span className="pdf-kpi-sub">{t.modeBPinless}</span>
              </>
            )}
          </div>
        </section>

        <section className="pdf-charts-row">
          <div className="pdf-panel">
            <div className="pdf-panel-head">
              <span className="pdf-panel-title">
                {language === 'zh-Hant'
                  ? `第 ${targetSet.setNumber} 組 · ${t.perRepForceHeading}`
                  : `Set #${targetSet.setNumber} · ${t.perRepForceHeading}`}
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
                {!isModeB && (
                  <span className="pdf-legend-warn">
                    <b aria-hidden="true">⚠</b>
                    {language === 'zh-Hant' ? '含離心剎車警示' : 'Brake Cue'}
                  </span>
                )}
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
              {singleTrendModel.isDailyAggregated && (
                <span className="pdf-panel-note">
                  {language === 'zh-Hant' ? '按日均值分布' : 'Daily avg'}
                </span>
              )}
            </div>

            <svg viewBox={`0 0 ${trendW} ${trendH}`} className="pdf-svg-chart">
              {[0, 10, 20].map((tick) => {
                if (tick > singleTrendModel.yAsiMax) return null;
                const y = tPadT + tPlotH - (tick / singleTrendModel.yAsiMax) * tPlotH;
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
                y1={singleTrendModel.limitY}
                x2={trendW - tPadR}
                y2={singleTrendModel.limitY}
                stroke="#DC2626"
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
              <rect
                x={trendW - tPadR - 50}
                y={singleTrendModel.limitY - 12}
                width="48"
                height="11"
                rx="3"
                fill="#FFFFFF"
              />
              <text
                x={trendW - tPadR - 3}
                y={singleTrendModel.limitY - 3.5}
                textAnchor="end"
                fontSize="7.5"
                fontWeight="700"
                fill="#DC2626"
              >
                {t.limit15Text}
              </text>

              {singleTrendModel.points.length > 1 && (
                <path
                  d={singleTrendModel.linePath}
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              )}

              {singleTrendModel.points.map((pt) => {
                const over = pt.avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT;
                const labelX =
                  pt.axisAnchor === 'end'
                    ? Math.min(trendW - 4, pt.x + 8)
                    : pt.axisAnchor === 'start'
                    ? Math.max(tPadL - 4, pt.x - 4)
                    : pt.x;
                const nearLimitRight =
                  Math.abs(pt.y - singleTrendModel.limitY) < 16 && pt.x > trendW - tPadR - 58;
                return (
                  <g key={pt.key}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="3.2"
                      fill={over ? '#DC2626' : '#059669'}
                      stroke="#FFFFFF"
                      strokeWidth="1.2"
                    />
                    {pt.setCount > 1 && (
                      <text
                        x={pt.x}
                        y={nearLimitRight || pt.y - 6 < tPadT ? pt.y + 11 : pt.y - 6}
                        textAnchor="middle"
                        fontSize="6.5"
                        fontWeight="700"
                        fill="#64748B"
                      >
                        ×{pt.setCount}
                      </text>
                    )}
                    {pt.showAxisLabel && (
                      <text
                        x={labelX}
                        y={trendH - 6}
                        textAnchor={pt.axisAnchor}
                        fontSize="8"
                        fill="#475569"
                      >
                        {pt.axisLabel}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        <section className={`pdf-diagnosis-strip ${singleDiagnosis.tone}`} data-pdf-diagnosis="true">
          <span className="pdf-diagnosis-kicker">
            {language === 'zh-Hant' ? '自動診斷結論' : 'Diagnostic Summary'}
          </span>
          <span className="pdf-diagnosis-text">{singleDiagnosis.text}</span>
        </section>

        {reps.length > 0 && (
          <section className="pdf-panel">
            <div className="pdf-panel-head" style={{ marginBottom: '6px' }}>
              <span className="pdf-panel-title">
                {language === 'zh-Hant'
                  ? `第 ${targetSet.setNumber} 組 · ${t.printPerRepTitle}`
                  : `Set #${targetSet.setNumber} · ${t.printPerRepTitle}`}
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

        <footer className="pdf-footer">
          <span>{t.pdfDisclaimer}</span>
        </footer>
      </article>
    );
  }

  // ============================================================================
  // BRANCH 2: Period Workout Report (1 Day / 1 Week / 1 Month + Single / Series)
  // ============================================================================
  const bounds = getDateWindowBounds(reportConfig.timeRange, reportConfig.anchorDate);
  const dateSpanLabel =
    bounds.startDate === bounds.endDate
      ? formatShortDate(`${bounds.endDate}T12:00:00`, bounds.endDate, language)
      : `${formatShortDate(`${bounds.startDate}T12:00:00`, bounds.startDate, language)} – ${formatShortDate(`${bounds.endDate}T12:00:00`, bounds.endDate, language)}`;

  const periodTitle =
    reportConfig.timeRange === '1d'
      ? t.pdfPeriod1DayTitle
      : reportConfig.timeRange === '7d'
      ? t.pdfPeriod1WeekTitle
      : t.pdfPeriod1MonthTitle;

  const referenceIso = filteredSets[0]?.dateIso ?? `${bounds.endDate}T12:00:00`;
  const generatedPeriodStamp = new Date(referenceIso).toLocaleString(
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

  const periodSets = filteredSets.toSorted(
    (a, b) => Date.parse(a.dateIso) - Date.parse(b.dateIso)
  );
  const exerciseBreakdown = buildExerciseBreakdown(filteredSets);

  const scopeBadge =
    reportConfig.exerciseScope === 'all'
      ? t.pdfAllExercisesLabel
      : reportConfig.exerciseScope === 'single' || reportConfig.selectedExercises.length === 1
      ? translateExercise(
          reportConfig.selectedExercises[0] ?? filteredSets[0]?.exerciseName ?? '',
          language
        )
      : `${t.pdfExerciseSeriesLabel} (${reportConfig.selectedExercises.length})`;

  const totalSets = filteredSets.length;
  const totalReps = filteredSets.reduce((acc, s) => acc + s.repsCompleted, 0);
  const totalTutSec = filteredSets.reduce((acc, s) => acc + s.tutSec, 0);
  const avgScorePct =
    totalSets > 0
      ? Math.round(filteredSets.reduce((acc, s) => acc + s.executionScorePct, 0) / totalSets)
      : 0;
  const avgAsiPct =
    totalSets > 0
      ? Math.round((filteredSets.reduce((acc, s) => acc + s.avgAsiPct, 0) / totalSets) * 10) / 10
      : 0;
  const balancedSetsCount = filteredSets.filter(
    (s) => s.avgAsiPct <= BIOMECHANICS.ASI_THRESHOLD_PCT
  ).length;
  const hasModeA = filteredSets.some((s) => s.mode === 'A');
  const modeASets = filteredSets.filter((s) => s.mode === 'A');
  const totalBrakeCues = modeASets.reduce((acc, s) => acc + s.brakeCueCount, 0);
  const peakPrelSet = modeASets.reduce<SetSummary | null>(
    (best, s) => (!best || s.peakPrelIndex > best.peakPrelIndex ? s : best),
    null
  );
  const maxPrelIndex = peakPrelSet?.peakPrelIndex ?? 0;
  const maxPeakLeftN = filteredSets.reduce((acc, s) => Math.max(acc, s.peakLeftN), 0);
  const maxPeakRightN = filteredSets.reduce((acc, s) => Math.max(acc, s.peakRightN), 0);
  const periodDiagnosis = buildPeriodDiagnosis(exerciseBreakdown, language);

  const periodRatingLabel =
    avgScorePct >= 90
      ? t.pdfRatingExcellent
      : avgScorePct >= 70
      ? t.pdfRatingGood
      : t.pdfRatingFocus;

  // Left Bar Chart Geometry (By Rep if 1 set, By Exercise if >1 exercises, By Set otherwise)
  const useSingleRepBars = totalSets === 1 && filteredSets[0].reps.length > 0;
  const useByExerciseBars = !useSingleRepBars && exerciseBreakdown.length > 1;
  const barItems = useSingleRepBars
    ? filteredSets[0].reps.map((r) => ({
        key: String(r.repNumber),
        label: String(r.repNumber),
        leftN: r.avgLeftN,
        rightN: r.avgRightN,
        overAsi: r.exceededAsi,
        brake: filteredSets[0].mode === 'A' && r.brakeCueTriggered,
      }))
    : useByExerciseBars
    ? exerciseBreakdown.slice(0, 8).map((ex) => ({
        key: ex.exerciseName,
        label: shortenAxisLabel(translateExercise(ex.exerciseName, language), 7),
        leftN: ex.avgLeftN,
        rightN: ex.avgRightN,
        overAsi: ex.avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT,
        brake: ex.brakeCueCount > 0,
      }))
    : periodSets.slice(-12).map((s) => {
        const f = getSetAverageForces(s);
        return {
          key: s.id,
          label: `#${s.setNumber}`,
          leftN: f.avgLeftN,
          rightN: f.avgRightN,
          overAsi: s.avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT,
          brake: s.mode === 'A' && s.brakeCueCount > 0,
        };
      });

  const barWTotal = 360;
  const barHTotal = 146;
  const bPadL = 32;
  const bPadR = 10;
  const bPadT = 22;
  const bPadB = 24;
  const bPlotW = barWTotal - bPadL - bPadR;
  const bPlotH = barHTotal - bPadT - bPadB;
  const maxPeriodForce = Math.max(
    120,
    ...barItems.flatMap((item) => [item.leftN, item.rightN])
  );
  const yPeriodForceMax = Math.ceil(maxPeriodForce / 40) * 40;
  const yPeriodForceTicks = [0, Math.round(yPeriodForceMax * 0.5), yPeriodForceMax];
  const groupW = barItems.length > 0 ? bPlotW / barItems.length : bPlotW;
  const singleBarW = Math.max(4, Math.min(13, groupW * 0.32));
  const barGap = Math.max(1.5, Math.min(4, groupW * 0.08));

  const leftChartTitle = useSingleRepBars
    ? `${translateExercise(filteredSets[0].exerciseName, language)} · ${t.perRepForceHeading}`
    : useByExerciseBars
    ? t.pdfChartByExercise
    : t.pdfChartBySet;

  // Right Trend Chart Geometry (Proportional by Calendar Date / Daily Aggregated)
  const trendW = 280;
  const trendH = 146;
  const tPadL = 32;
  const tPadR = 26;
  const tPadT = 18;
  const tPadB = 22;
  const tPlotH = trendH - tPadT - tPadB;
  const periodTrendModel = buildTrendChartModel(
    periodSets,
    language,
    trendW,
    trendH,
    tPadL,
    tPadR,
    tPadT,
    tPadB
  );

  return (
    <article
      className="print-report-root"
      aria-label={periodTitle}
      data-print-report-range={reportConfig.timeRange}
      data-print-report-sets={String(totalSets)}
    >
      <header className="pdf-masthead">
        <div className="pdf-masthead-left">
          <div className="pdf-brand-row">
            <BrandBadgeSvg />
            <div>
              <h1 className="pdf-title">{periodTitle}</h1>
              <div className="pdf-subtitle">
                {dateSpanLabel} · {scopeBadge} · {t.printSub}
                {excludeShortSets && excludedShortCount > 0 && (
                  <span className="pdf-subtitle-filter">
                    {' · '}
                    {language === 'zh-Hant'
                      ? `已排除 ${excludedShortCount} 組 <${MIN_REPORT_SET_REPS} 下測試紀錄`
                      : `Excluded ${excludedShortCount} short set${excludedShortCount > 1 ? 's' : ''} (<${MIN_REPORT_SET_REPS} reps)`}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="pdf-masthead-right">
          <div className="pdf-mode-badge">
            {dateSpanLabel} · {scopeBadge}
          </div>
          <div className="pdf-meta-line">
            <span>{t.pdfGeneratedAt}: </span>
            <strong>{generatedPeriodStamp}</strong>
          </div>
          <div className="pdf-meta-line mono">
            <span>{t.pdfFilenameLabel}: </span>
            <strong>{filename}.pdf</strong>
          </div>
        </div>
      </header>

      {totalSets === 0 ? (
        <section className="pdf-panel">
          <div className="pdf-empty">{t.pdfNoMatchedSets}</div>
        </section>
      ) : (
        <>
          <section className="pdf-kpi-grid">
            <div className="pdf-kpi-card">
              <span className="pdf-kpi-lbl">{t.pdfKpiAvgScore}</span>
              <span
                className="pdf-kpi-val"
                style={{ color: avgScorePct >= 90 ? '#059669' : '#D97706' }}
              >
                {avgScorePct}%
              </span>
              <span className="pdf-kpi-sub">{periodRatingLabel}</span>
            </div>

            <div className="pdf-kpi-card">
              <span className="pdf-kpi-lbl">{t.pdfKpiPeriodAsi}</span>
              <span
                className="pdf-kpi-val"
                style={{
                  color: avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT ? '#DC2626' : '#059669',
                }}
              >
                {avgAsiPct.toFixed(1)}%
              </span>
              <span className="pdf-kpi-sub">
                {t.pdfKpiBalancedSets}: {balancedSetsCount}/{totalSets}
              </span>
            </div>

            <div className="pdf-kpi-card">
              <span className="pdf-kpi-lbl">{t.pdfKpiTotalVolume}</span>
              <span className="pdf-kpi-val" style={{ fontSize: '14pt' }}>
                {totalSets} {t.setsUnit} · {totalReps} {t.repsUnit}
              </span>
              <span className="pdf-kpi-sub">
                {t.tutLabel}: {totalTutSec.toFixed(1)}s · {exerciseBreakdown.length}{' '}
                {t.pdfExercisesUnit}
              </span>
            </div>

            <div className="pdf-kpi-card">
              {hasModeA ? (
                <>
                  <span className="pdf-kpi-lbl">{t.brakeCuesLabel}</span>
                  <span
                    className="pdf-kpi-val"
                    style={{ color: totalBrakeCues > 0 ? '#D97706' : '#059669' }}
                  >
                    {totalBrakeCues}
                  </span>
                  <span className="pdf-kpi-sub">
                    {t.peakPrelLabel}: <strong>{maxPrelIndex}</strong>
                    {peakPrelSet && maxPrelIndex > 0 && (
                      <span className="pdf-kpi-source">
                        {language === 'zh-Hant'
                          ? `（#${peakPrelSet.setNumber} ${translateExercise(peakPrelSet.exerciseName, language)}）`
                          : ` (#${peakPrelSet.setNumber} ${translateExercise(peakPrelSet.exerciseName, language)})`}
                      </span>
                    )}
                  </span>
                </>
              ) : (
                <>
                  <span className="pdf-kpi-lbl">{t.pdfPeakLR}</span>
                  <span className="pdf-kpi-val" style={{ fontSize: '14pt' }}>
                    {maxPeakLeftN.toFixed(0)} / {maxPeakRightN.toFixed(0)} N
                  </span>
                  <span className="pdf-kpi-sub">{t.modeBPinless}</span>
                </>
              )}
            </div>
          </section>

          <section className="pdf-charts-row">
            <div className="pdf-panel">
              <div className="pdf-panel-head">
                <span className="pdf-panel-title">{leftChartTitle}</span>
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
                  {hasModeA && (
                    <span className="pdf-legend-warn">
                      <b aria-hidden="true">⚠</b>
                      {language === 'zh-Hant' ? '含離心剎車警示' : 'Brake Cue'}
                    </span>
                  )}
                </div>
              </div>

              <svg viewBox={`0 0 ${barWTotal} ${barHTotal}`} className="pdf-svg-chart">
                {yPeriodForceTicks.map((tick) => {
                  const y = bPadT + bPlotH - (tick / yPeriodForceMax) * bPlotH;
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

                {barItems.map((item, idx) => {
                  const cx = bPadL + idx * groupW + groupW / 2;
                  const leftH = (item.leftN / yPeriodForceMax) * bPlotH;
                  const rightH = (item.rightN / yPeriodForceMax) * bPlotH;
                  const leftX = cx - barGap / 2 - singleBarW;
                  const rightX = cx + barGap / 2;
                  const leftY = bPadT + bPlotH - leftH;
                  const rightY = bPadT + bPlotH - rightH;

                  return (
                    <g key={item.key}>
                      {item.overAsi && (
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
                        fill={item.overAsi ? '#DC2626' : '#D97706'}
                      />
                      {hasModeA && item.brake && (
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
                        fontSize={useByExerciseBars ? '7' : '8'}
                        fontWeight={item.overAsi ? '700' : '500'}
                        fill={item.overAsi ? '#DC2626' : '#475569'}
                      >
                        {item.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="pdf-panel">
              <div className="pdf-panel-head">
                <span className="pdf-panel-title">{t.pdfChartPeriodTrend}</span>
                {periodTrendModel.isDailyAggregated && (
                  <span className="pdf-panel-note">
                    {language === 'zh-Hant' ? '按日均值分布' : 'Daily avg'}
                  </span>
                )}
              </div>

              <svg viewBox={`0 0 ${trendW} ${trendH}`} className="pdf-svg-chart">
                {[0, 10, 20].map((tick) => {
                  if (tick > periodTrendModel.yAsiMax) return null;
                  const y = tPadT + tPlotH - (tick / periodTrendModel.yAsiMax) * tPlotH;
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
                  y1={periodTrendModel.limitY}
                  x2={trendW - tPadR}
                  y2={periodTrendModel.limitY}
                  stroke="#DC2626"
                  strokeWidth="1.2"
                  strokeDasharray="4 3"
                />
                <rect
                  x={trendW - tPadR - 50}
                  y={periodTrendModel.limitY - 12}
                  width="48"
                  height="11"
                  rx="3"
                  fill="#FFFFFF"
                />
                <text
                  x={trendW - tPadR - 3}
                  y={periodTrendModel.limitY - 3.5}
                  textAnchor="end"
                  fontSize="7.5"
                  fontWeight="700"
                  fill="#DC2626"
                >
                  {t.limit15Text}
                </text>

                {periodTrendModel.points.length > 1 && (
                  <path
                    d={periodTrendModel.linePath}
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                )}

                {periodTrendModel.points.map((pt) => {
                  const over = pt.avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT;
                  const labelX =
                    pt.axisAnchor === 'end'
                      ? Math.min(trendW - 4, pt.x + 8)
                      : pt.axisAnchor === 'start'
                      ? Math.max(tPadL - 4, pt.x - 4)
                      : pt.x;
                  const nearLimitRight =
                    Math.abs(pt.y - periodTrendModel.limitY) < 16 && pt.x > trendW - tPadR - 58;
                  return (
                    <g key={pt.key}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="3.2"
                        fill={over ? '#DC2626' : '#059669'}
                        stroke="#FFFFFF"
                        strokeWidth="1.2"
                      />
                      {pt.setCount > 1 && (
                        <text
                          x={pt.x}
                          y={nearLimitRight || pt.y - 6 < tPadT ? pt.y + 11 : pt.y - 6}
                          textAnchor="middle"
                          fontSize="6.5"
                          fontWeight="700"
                          fill="#64748B"
                        >
                          ×{pt.setCount}
                        </text>
                      )}
                      {pt.showAxisLabel && (
                        <text
                          x={labelX}
                          y={trendH - 6}
                          textAnchor={pt.axisAnchor}
                          fontSize="8"
                          fill="#475569"
                        >
                          {pt.axisLabel}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>

          <section className={`pdf-diagnosis-strip ${periodDiagnosis.tone}`} data-pdf-diagnosis="true">
            <span className="pdf-diagnosis-kicker">
              {language === 'zh-Hant' ? '自動診斷結論' : 'Diagnostic Summary'}
            </span>
            <span className="pdf-diagnosis-text">{periodDiagnosis.text}</span>
          </section>

          {exerciseBreakdown.length > 1 && (
            <section className="pdf-panel" data-pdf-exercise-breakdown="true">
              <div className="pdf-panel-head" style={{ marginBottom: '4px' }}>
                <span className="pdf-panel-title">{t.pdfExerciseBreakdownTitle}</span>
              </div>
              <table className="pdf-table">
                <thead>
                  <tr>
                    <th>{t.pdfColExercise}</th>
                    <th>{t.pdfColMode}</th>
                    <th>{t.pdfColSets}</th>
                    <th>{t.pdfColTotalReps}</th>
                    <th>{t.pdfColAvgLR}</th>
                    <th>{t.colAvgAsi}</th>
                    <th>{t.pdfColScore}</th>
                    <th className="pdf-th-center">{t.colBrake}</th>
                  </tr>
                </thead>
                <tbody>
                  {exerciseBreakdown.map((ex) => (
                    <tr key={ex.exerciseName}>
                      <td style={{ fontWeight: 700 }}>{translateExercise(ex.exerciseName, language)}</td>
                      <td className="mono">{ex.mode}</td>
                      <td>{ex.setCount}</td>
                      <td>{ex.totalReps}</td>
                      <td>
                        {ex.avgLeftN.toFixed(1)} / {ex.avgRightN.toFixed(1)}
                      </td>
                      <td
                        style={{
                          fontWeight: 700,
                          color: ex.avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT ? '#DC2626' : '#059669',
                        }}
                      >
                        {ex.avgAsiPct.toFixed(1)}%
                      </td>
                      <td>{ex.avgScorePct}%</td>
                      <td
                        className={ex.mode === 'B' ? 'pdf-cell-na' : 'pdf-cell-center'}
                        style={
                          ex.mode !== 'B' && ex.brakeCueCount > 0
                            ? { color: '#B45309', fontWeight: 700 }
                            : undefined
                        }
                      >
                        {ex.mode === 'B' ? '—' : ex.brakeCueCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <section className="pdf-panel" data-pdf-session-log="true">
            <div className="pdf-panel-head" style={{ marginBottom: '4px' }}>
              <span className="pdf-panel-title">
                {t.pdfSessionLogTitle} ({totalSets})
              </span>
            </div>
            <table className="pdf-table pdf-table-compact">
              <thead>
                <tr>
                  <th>{t.pdfColDate}</th>
                  <th>#</th>
                  <th>{t.pdfColExercise}</th>
                  <th>{t.pdfColMode}</th>
                  <th>{t.pdfColTotalReps}</th>
                  <th>{t.tutLabel}</th>
                  <th>{t.pdfColAvgLR}</th>
                  <th>{t.colAvgAsi}</th>
                  <th className="pdf-th-center">{t.colBrake}</th>
                  <th>{t.pdfColSync}</th>
                  <th>{t.pdfStatusCol}</th>
                </tr>
              </thead>
              <tbody>
                {filteredSets.map((item) => {
                  const forces = getSetAverageForces(item);
                  const isAsym = item.avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT;
                  const isBrake = item.mode === 'A' && item.brakeCueCount > 0;
                  return (
                    <tr key={item.id}>
                      <td>{formatShortDate(item.dateIso, item.displayDate, language)}</td>
                      <td className="mono">#{item.setNumber}</td>
                      <td style={{ fontWeight: 600 }}>{translateExercise(item.exerciseName, language)}</td>
                      <td className="mono">
                        {item.mode}
                        {item.mode === 'A' ? ` (k=${item.pulleyK})` : ''}
                      </td>
                      <td>{item.repsCompleted}</td>
                      <td>{item.tutSec.toFixed(1)}s</td>
                      <td>
                        {forces.avgLeftN.toFixed(0)} / {forces.avgRightN.toFixed(0)}
                      </td>
                      <td
                        style={{
                          fontWeight: 700,
                          color: isAsym ? '#DC2626' : '#059669',
                        }}
                      >
                        {item.avgAsiPct.toFixed(1)}%
                      </td>
                      <td
                        className={item.mode === 'B' ? 'pdf-cell-na' : 'pdf-cell-center'}
                        style={
                          item.mode === 'A' && item.brakeCueCount > 0
                            ? { color: '#B45309', fontWeight: 700 }
                            : undefined
                        }
                      >
                        {item.mode === 'B' ? '—' : item.brakeCueCount}
                      </td>
                      <td>{item.syncSource === 'FLASH_SYNC' ? t.syncFlashBadge : t.syncLiveBadge}</td>
                      <td>
                        <span
                          className={`pdf-status-tag ${isAsym ? 'asym' : isBrake ? 'brake' : 'ok'}`}
                        >
                          {isAsym ? t.pdfStatusAsym : isBrake ? t.pdfStatusBrake : t.pdfStatusOk}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          <section className="pdf-panel">
            <div className="pdf-panel-head" style={{ marginBottom: '4px' }}>
              <span className="pdf-panel-title">{t.pdfHardwareSnapshot}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', fontSize: '8pt' }}>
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
          </section>
        </>
      )}

      <footer className="pdf-footer">
        <span>{t.pdfDisclaimer}</span>
      </footer>
    </article>
  );
});
