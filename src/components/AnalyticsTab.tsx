import { useMemo, useState } from 'react';
import { BIOMECHANICS } from '../ble/gattCodec';
import {
  formatShortDate,
  translateExercise,
  TRANSLATIONS,
} from '../i18n/translations';
import type { WorkoutStore } from '../store/useWorkoutStore';
import { buildPdfFilename } from '../utils/pdfExport';
import { AsiTrendChart } from './AsiTrendChart';
import { FileTextIcon, FlameIcon } from './Icons';
import { PdfExportModal } from './PdfExportModal';
import { RepForceChart } from './RepForceChart';

interface AnalyticsTabProps {
  store: WorkoutStore;
}

export function AnalyticsTab({ store }: AnalyticsTabProps) {
  const { language, workoutHistory, selectedSet, setSelectedSetId } = store;
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const t = TRANSLATIONS[language];

  const selectedIsModeB = selectedSet.mode === 'B';
  const pdfFilenamePreview = buildPdfFilename(selectedSet, language);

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
            <span className="card-kicker">
              {language === 'zh-Hant'
                ? `第 ${selectedSet.setNumber} 組 · ${translateExercise(selectedSet.exerciseName, language)}`
                : `Set #${selectedSet.setNumber} · ${selectedSet.exerciseName}`}
            </span>
            <span className={`mode-chip ${selectedIsModeB ? 'mode-b' : 'mode-a'}`}>
              {language === 'zh-Hant' ? `模式 ${selectedSet.mode}` : `Mode ${selectedSet.mode}`}
            </span>
          </div>

          <button
            type="button"
            className="btn btn-connect btn-sm"
            title={`${t.pdfFilenameLabel}: ${pdfFilenamePreview}.pdf`}
            onClick={() => setPdfModalOpen(true)}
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
      </section>

      {/* Full-Width Per-Rep Force Chart */}
      <section className="bento-card span-12">
        <div className="card-kicker-row">
          <span className="card-kicker">{t.perRepForceHeading}</span>
          <span className="tabular" style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 700 }}>
            {selectedSet.repsCompleted} {t.repsUnit}
          </span>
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

      {/* Full-Width 4-Week Bilateral ASI % Trend Line Chart */}
      <section className="bento-card span-12">
        <div className="card-kicker-row">
          <span className="card-kicker">{t.asiTrendHeading}</span>
          <span style={{ fontSize: '12px', color: '#FDA4AF', fontWeight: 700, whiteSpace: 'nowrap' }}>
            {t.limit15Text}
          </span>
        </div>
        <AsiTrendChart history={workoutHistory} language={language} />
      </section>

      {/* Weekly Consistency & Balanced Streak */}
      <section className="bento-card span-12">
        <div className="card-kicker-row" style={{ flexWrap: 'wrap' }}>
          <span className="card-kicker">{t.weeklyConsistency}</span>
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

        <div className="week-bars" aria-label={t.weeklyConsistency}>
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

      <PdfExportModal store={store} open={pdfModalOpen} onClose={() => setPdfModalOpen(false)} />
    </div>
  );
}
