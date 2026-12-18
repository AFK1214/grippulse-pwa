import { useId, useMemo, useState } from 'react';
import { BIOMECHANICS } from '../ble/gattCodec';
import {
  formatShortDate,
  translateExercise,
  TRANSLATIONS,
} from '../i18n/translations';
import type { WorkoutStore } from '../store/useWorkoutStore';
import { buildPdfFilename } from '../utils/pdfExport';
import { AsiTrendChart } from './AsiTrendChart';
import { FileTextIcon, FlameIcon, HelpCircleIcon } from './Icons';
import { RepForceChart } from './RepForceChart';

interface AnalyticsTabProps {
  store: WorkoutStore;
  onOpenPdfModal: (presetSetId?: string) => void;
}

export function AnalyticsTab({ store, onOpenPdfModal }: AnalyticsTabProps) {
  const { language, workoutHistory, selectedSet, setSelectedSetId } = store;
  const [showRepHelp, setShowRepHelp] = useState(false);
  const [showTrendHelp, setShowTrendHelp] = useState(false);
  const repHelpId = useId();
  const trendHelpId = useId();
  const t = TRANSLATIONS[language];

  const selectedIsModeB = selectedSet.mode === 'B';
  const hasHistory = workoutHistory.length > 0;
  const pdfFilenamePreview = buildPdfFilename(selectedSet, language);

  const repPlainSummary = useMemo(() => {
    if (selectedSet.reps.length === 0) {
      return { warn: false, text: t.chartNoReps };
    }
    const hasAsiAlerts = selectedSet.asiAlertReps.length > 0;
    const hasBrakes = !selectedIsModeB && selectedSet.brakeCueCount > 0;

    if (!hasAsiAlerts && !hasBrakes) {
      return {
        warn: false,
        text:
          language === 'zh-Hant'
            ? `這組 ${selectedSet.repsCompleted} 下左右手發力都很均勻（平均差距 ${selectedSet.avgAsiPct.toFixed(1)}%），完全沒有偏一邊，控制得非常穩！`
            : `All ${selectedSet.repsCompleted} reps were evenly balanced (avg ${selectedSet.avgAsiPct.toFixed(1)}% gap) — great control!`,
      };
    }

    const parts: string[] = [];
    if (hasAsiAlerts) {
      const listStr = selectedSet.asiAlertReps.join(language === 'zh-Hant' ? '、' : ', ');
      parts.push(
        language === 'zh-Hant'
          ? `第 ${listStr} 下左右出力差距超過 15%，建議下一組專注讓較弱側同步發力`
          : `Reps ${listStr} exceeded the 15% L/R gap — focus on driving the weaker side evenly`
      );
    }
    if (hasBrakes) {
      const brakeList = selectedSet.brakeCueReps.join(language === 'zh-Hant' ? '、' : ', ');
      parts.push(
        language === 'zh-Hant'
          ? `第 ${brakeList} 下離心下放過快，下一次放慢控制會更安全`
          : `Reps ${brakeList} lowered too fast — slow down the return phase next set`
      );
    }
    return {
      warn: true,
      text: `${parts.join(language === 'zh-Hant' ? '；' : '; ')}${language === 'zh-Hant' ? '。' : '.'}`,
    };
  }, [language, selectedIsModeB, selectedSet, t.chartNoReps]);

  const trendPlainSummary = useMemo(() => {
    const ordered = [...workoutHistory].slice(0, 12).reverse();
    if (ordered.length === 0) {
      return { warn: false, text: t.chartNoHistory };
    }
    const oldest = ordered[0];
    const latest = ordered[ordered.length - 1];
    if (
      ordered.length >= 2 &&
      latest.avgAsiPct < oldest.avgAsiPct - 1 &&
      latest.avgAsiPct <= BIOMECHANICS.ASI_THRESHOLD_PCT
    ) {
      return {
        warn: false,
        text:
          language === 'zh-Hant'
            ? `明顯進步！左右差距從 ${oldest.avgAsiPct.toFixed(1)}% 一路降到最新 ${latest.avgAsiPct.toFixed(1)}%，已穩穩落在 15% 安全線下方。`
            : `Great progress! Your imbalance dropped from ${oldest.avgAsiPct.toFixed(1)}% down to ${latest.avgAsiPct.toFixed(1)}%, comfortably below the 15% limit.`,
      };
    }
    if (latest.avgAsiPct <= BIOMECHANICS.ASI_THRESHOLD_PCT) {
      return {
        warn: false,
        text:
          language === 'zh-Hant'
            ? `最新平均差距為 ${latest.avgAsiPct.toFixed(1)}%，維持在 15% 平衡線以下，左右對稱度表現穩定。`
            : `Your latest average gap is ${latest.avgAsiPct.toFixed(1)}%, staying steadily below the 15% balance line.`,
      };
    }
    return {
      warn: true,
      text:
        language === 'zh-Hant'
          ? `最新平均差距為 ${latest.avgAsiPct.toFixed(1)}%（高於 15% 警戒線），訓練時跟著手腕震動提示補力，線條就會逐步往下掉。`
          : `Your latest average gap is ${latest.avgAsiPct.toFixed(1)}% (above the 15% line). Follow the wrist pulse to squeeze the weaker side and bring the line down.`,
    };
  }, [language, t.chartNoHistory, workoutHistory]);

  const balancedStreak = useMemo(() => {
    let streak = 0;
    for (const s of workoutHistory) {
      if (s.avgAsiPct <= BIOMECHANICS.ASI_THRESHOLD_PCT) {
        streak += 1;
      } else {
        break;
      }
    }
    return streak;
  }, [workoutHistory]);

  const weeklyActivity = useMemo(() => {
    const counts = [0, 0, 0, 0, 0, 0, 0];
    for (const s of workoutHistory) {
      const d = new Date(s.dateIso);
      if (!Number.isNaN(d.getTime())) {
        const monIdx = (d.getDay() + 6) % 7;
        counts[monIdx] += 1;
      }
    }
    const maxCount = Math.max(1, ...counts);
    return t.weekDays.map((label, idx) => ({
      label,
      count: counts[idx],
      heightPct: counts[idx] > 0 ? Math.max(36, Math.round((counts[idx] / maxCount) * 100)) : 18,
    }));
  }, [t.weekDays, workoutHistory]);

  return (
    <div className="bento-detailed">
      {/* Analytics Top Control Strip + PDF Trigger */}
      <section className="bento-card span-12" style={{ padding: '16px 20px', gap: '12px' }}>
        <div className="live-strip-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
            <h2 className="card-kicker">
              {!hasHistory
                ? t.analyticsNoRecords
                : language === 'zh-Hant'
                ? `第 ${selectedSet.setNumber} 組 · ${translateExercise(selectedSet.exerciseName, language)}`
                : `Set #${selectedSet.setNumber} · ${selectedSet.exerciseName}`}
            </h2>
            {hasHistory && (
              <span className={`mode-chip ${selectedIsModeB ? 'mode-b' : 'mode-a'}`}>
                {language === 'zh-Hant' ? `模式 ${selectedSet.mode}` : `Mode ${selectedSet.mode}`}
              </span>
            )}
          </div>

          <button
            type="button"
            className="btn btn-connect btn-sm"
            disabled={!hasHistory}
            title={`${t.pdfFilenameLabel}: ${pdfFilenamePreview}.pdf`}
            onClick={() => onOpenPdfModal(selectedSet.id)}
          >
            <FileTextIcon size={15} />
            <span>{t.exportPdf}</span>
          </button>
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
              style={
                hasHistory
                  ? { color: selectedSet.executionScorePct >= 90 ? '#4ADE80' : '#FDBA74' }
                  : undefined
              }
            >
              {hasHistory ? `${selectedSet.executionScorePct}%` : '—'}
            </span>
          </div>
          <div className="stat-tile">
            <span className="stat-lbl">{t.tutLabel}</span>
            <span className="stat-val">{hasHistory ? `${selectedSet.tutSec.toFixed(1)}s` : '—'}</span>
          </div>
          <div className="stat-tile">
            <span className="stat-lbl">{t.avgAsiLabel}</span>
            <span
              className="stat-val"
              style={
                hasHistory
                  ? { color: selectedSet.avgAsiPct > 15 ? '#FDA4AF' : '#4ADE80' }
                  : undefined
              }
            >
              {hasHistory ? `${selectedSet.avgAsiPct.toFixed(1)}%` : '—'}
            </span>
          </div>
        </div>
      </section>

      {/* Full-Width Per-Rep Force Chart */}
      <section className="bento-card span-12">
        <div className="card-kicker-row">
          <div className="chart-title-group">
            <h2 className="card-kicker">{t.perRepForceHeading}</h2>
            <button
              type="button"
              className={`chart-help-btn ${showRepHelp ? 'active' : ''}`}
              aria-expanded={showRepHelp}
              aria-controls={repHelpId}
              onClick={() => setShowRepHelp((prev) => !prev)}
            >
              <HelpCircleIcon size={13} />
              <span>{showRepHelp ? t.chartHelpClose : t.chartHelpBtn}</span>
            </button>
          </div>
          <span className="tabular" style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 700, whiteSpace: 'nowrap' }}>
            {selectedSet.repsCompleted} {t.repsUnit}
          </span>
        </div>

        {showRepHelp && (
          <div id={repHelpId} className="chart-help-panel">
            <div className={`chart-help-takeaway ${repPlainSummary.warn ? 'warn' : ''}`}>
              <strong>
                {t.chartHelpTakeawayBadge}
                {language === 'zh-Hant' ? '：' : ': '}
              </strong>
              <span>{repPlainSummary.text}</span>
            </div>
            <p style={{ margin: 0, color: 'var(--text-primary)', fontWeight: 600 }}>
              {t.repChartHelpIntro}
            </p>
            <ul className="chart-help-list">
              <li>
                <span className="chart-help-dot sky" aria-hidden="true" />
                <span>{t.repChartHelpBars}</span>
              </li>
              <li>
                <span className="chart-help-dot rose" aria-hidden="true" />
                <span>{t.repChartHelpAlert}</span>
              </li>
              {!selectedIsModeB && (
                <li>
                  <span className="chart-help-dot orange" aria-hidden="true" />
                  <span>{t.repChartHelpModeA}</span>
                </li>
              )}
            </ul>
          </div>
        )}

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

      {/* Full-Width 4-Week Bilateral ASI % Trend Line Chart */}
      <section className="bento-card span-12">
        <div className="card-kicker-row">
          <div className="chart-title-group">
            <h2 className="card-kicker">{t.asiTrendHeading}</h2>
            <button
              type="button"
              className={`chart-help-btn ${showTrendHelp ? 'active' : ''}`}
              aria-expanded={showTrendHelp}
              aria-controls={trendHelpId}
              onClick={() => setShowTrendHelp((prev) => !prev)}
            >
              <HelpCircleIcon size={13} />
              <span>{showTrendHelp ? t.chartHelpClose : t.chartHelpBtn}</span>
            </button>
          </div>
          <span style={{ fontSize: '12px', color: '#FDA4AF', fontWeight: 700, whiteSpace: 'nowrap' }}>
            {t.limit15Text}
          </span>
        </div>

        {showTrendHelp && (
          <div id={trendHelpId} className="chart-help-panel">
            <div className={`chart-help-takeaway ${trendPlainSummary.warn ? 'warn' : ''}`}>
              <strong>
                {t.chartHelpTakeawayBadge}
                {language === 'zh-Hant' ? '：' : ': '}
              </strong>
              <span>{trendPlainSummary.text}</span>
            </div>
            <p style={{ margin: 0, color: 'var(--text-primary)', fontWeight: 600 }}>
              {t.trendChartHelpIntro}
            </p>
            <ul className="chart-help-list">
              <li>
                <span className="chart-help-dot sky" aria-hidden="true" />
                <span>{t.trendChartHelpLower}</span>
              </li>
              <li>
                <span className="chart-help-dot rose" aria-hidden="true" />
                <span>{t.trendChartHelpLimit}</span>
              </li>
              <li>
                <span className="chart-help-dot green" aria-hidden="true" />
                <span>{t.trendChartHelpTap}</span>
              </li>
            </ul>
          </div>
        )}

        <AsiTrendChart history={workoutHistory} language={language} />
      </section>

      {/* Weekly Consistency & Balanced Streak */}
      <section className="bento-card span-12">
        <div className="card-kicker-row" style={{ flexWrap: 'wrap' }}>
          <h2 className="card-kicker">{t.weeklyConsistency}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="streak-pill tabular">
              <FlameIcon size={12} />
              <span>
                {t.streakLabel}: {balancedStreak} {t.streakUnit}
              </span>
            </span>
            <span className="tabular" style={{ fontSize: '12px', color: '#86EFAC', fontWeight: 700 }}>
              {workoutHistory.length} {t.setsLoggedSuffix}
            </span>
          </div>
        </div>

        <div
          className="week-bars"
          role="img"
          aria-label={`${t.weeklyConsistency}: ${workoutHistory.length} ${t.setsLoggedSuffix}`}
        >
          {weeklyActivity.map((day, idx) => (
            <div key={`${day.label}-${idx}`} className="week-day-col">
              <div className="week-bar-track">
                <div
                  className={`week-bar-fill ${day.count > 0 ? 'active' : ''}`}
                  style={{ height: `${day.heightPct}%` }}
                />
              </div>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
                {day.label}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
