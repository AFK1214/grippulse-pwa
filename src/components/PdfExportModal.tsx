import { useId, useMemo, useRef, useState } from 'react';
import { DIALOG_CLOSEDBY_ANY, useModalDialog } from '../hooks/useModalDialog';
import {
  formatShortDate,
  translateExercise,
  TRANSLATIONS,
} from '../i18n/translations';
import type { WorkoutStore } from '../store/useWorkoutStore';
import {
  buildPdfReportFilename,
  exportPdfWithFilename,
  filterSetsForPdfReport,
  getAvailableExercises,
  getDateWindowBounds,
  getDefaultAnchorDate,
  getSetsInDateWindow,
  type PdfExerciseScope,
  type PdfReportConfig,
  type PdfTimeRange,
} from '../utils/pdfExport';
import { FileTextIcon, XIcon } from './Icons';

const MIN_REPORT_SET_REPS = 4;
const PDF_SHORT_FILTER_EVENT = 'grippulse:pdf-short-filter';

interface PdfExportModalProps {
  store: WorkoutStore;
  open: boolean;
  config: PdfReportConfig;
  onChangeConfig: (updater: (prev: PdfReportConfig) => PdfReportConfig) => void;
  onClose: () => void;
}

export function PdfExportModal({
  store,
  open,
  config,
  onChangeConfig,
  onClose,
}: PdfExportModalProps) {
  const { language, workoutHistory, selectedSet, setSelectedSetId } = store;
  const t = TRANSLATIONS[language];
  const [excludeShortSets, setExcludeShortSets] = useState(true);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const handleToggleShortSets = (next: boolean) => {
    setExcludeShortSets(next);
    window.dispatchEvent(new CustomEvent<boolean>(PDF_SHORT_FILTER_EVENT, { detail: next }));
  };
  const titleId = useId();
  const selectId = useId();
  const dateInputId = useId();
  const shortFilterId = useId();

  useModalDialog(dialogRef, open, onClose);

  const availableExercises = useMemo(
    () => getAvailableExercises(workoutHistory),
    [workoutHistory]
  );

  const latestDateKey = useMemo(
    () => getDefaultAnchorDate(workoutHistory),
    [workoutHistory]
  );

  const windowSets = useMemo(() => {
    if (config.timeRange === 'single_set') return [];
    const base = getSetsInDateWindow(workoutHistory, config.timeRange, config.anchorDate);
    return excludeShortSets ? base.filter((s) => s.repsCompleted >= MIN_REPORT_SET_REPS) : base;
  }, [config.anchorDate, config.timeRange, excludeShortSets, workoutHistory]);

  const windowCountsByExercise = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of windowSets) {
      map.set(s.exerciseName, (map.get(s.exerciseName) ?? 0) + 1);
    }
    return map;
  }, [windowSets]);

  const rawFilteredSets = useMemo(
    () => filterSetsForPdfReport(workoutHistory, config, selectedSet),
    [config, selectedSet, workoutHistory]
  );

  const filteredSets = useMemo(() => {
    if (config.timeRange === 'single_set') return rawFilteredSets;
    return excludeShortSets
      ? rawFilteredSets.filter((s) => s.repsCompleted >= MIN_REPORT_SET_REPS)
      : rawFilteredSets;
  }, [config.timeRange, excludeShortSets, rawFilteredSets]);

  const excludedShortCount = useMemo(() => {
    if (config.timeRange === 'single_set') {
      return excludeShortSets
        ? workoutHistory.filter((s) => s.repsCompleted < MIN_REPORT_SET_REPS).length
        : 0;
    }
    return rawFilteredSets.length - filteredSets.length;
  }, [config.timeRange, excludeShortSets, filteredSets.length, rawFilteredSets.length, workoutHistory]);

  const pdfFilename = useMemo(
    () => buildPdfReportFilename(config, filteredSets, selectedSet, language),
    [config, filteredSets, language, selectedSet]
  );

  const periodBounds = useMemo(() => {
    if (config.timeRange === 'single_set') return null;
    return getDateWindowBounds(config.timeRange, config.anchorDate);
  }, [config.anchorDate, config.timeRange]);

  const summaryStats = useMemo(() => {
    if (filteredSets.length === 0) {
      return { sets: 0, reps: 0, exercises: 0, avgAsi: 0 };
    }
    const sets = filteredSets.length;
    const reps = filteredSets.reduce((sum, s) => sum + s.repsCompleted, 0);
    const exercises = new Set(filteredSets.map((s) => s.exerciseName)).size;
    const avgAsi =
      Math.round((filteredSets.reduce((sum, s) => sum + s.avgAsiPct, 0) / sets) * 10) / 10;
    return { sets, reps, exercises, avgAsi };
  }, [filteredSets]);

  const handleSelectRange = (nextRange: PdfTimeRange) => {
    onChangeConfig((prev) => {
      if (nextRange === 'single_set') {
        return { ...prev, timeRange: 'single_set' };
      }
      const nextAnchor = /^\d{4}-\d{2}-\d{2}$/.test(prev.anchorDate)
        ? prev.anchorDate
        : latestDateKey;
      const nextWindow = getSetsInDateWindow(workoutHistory, nextRange, nextAnchor);
      let nextSelected = prev.selectedExercises;
      if (prev.exerciseScope === 'single' && nextSelected.length === 0) {
        const firstEx = nextWindow[0]?.exerciseName ?? availableExercises[0];
        nextSelected = firstEx ? [firstEx] : [];
      } else if (prev.exerciseScope === 'multi' && nextSelected.length === 0) {
        nextSelected =
          nextWindow.length > 0
            ? Array.from(new Set(nextWindow.map((s) => s.exerciseName)))
            : availableExercises;
      }
      return {
        ...prev,
        timeRange: nextRange,
        anchorDate: nextAnchor,
        selectedExercises: nextSelected,
      };
    });
  };

  const handleSelectScope = (nextScope: PdfExerciseScope) => {
    onChangeConfig((prev) => {
      if (nextScope === 'all') {
        return { ...prev, exerciseScope: 'all' };
      }
      if (nextScope === 'single') {
        const existingValid = prev.selectedExercises.find((ex) =>
          availableExercises.includes(ex)
        );
        const preferred =
          existingValid ?? windowSets[0]?.exerciseName ?? availableExercises[0];
        return {
          ...prev,
          exerciseScope: 'single',
          selectedExercises: preferred ? [preferred] : [],
        };
      }
      const currentValid = prev.selectedExercises.filter((ex) =>
        availableExercises.includes(ex)
      );
      const seededMulti =
        currentValid.length > 0
          ? currentValid
          : windowSets.length > 0
          ? Array.from(new Set(windowSets.map((s) => s.exerciseName)))
          : availableExercises;
      return {
        ...prev,
        exerciseScope: 'multi',
        selectedExercises: seededMulti,
      };
    });
  };

  const handleExerciseChipClick = (exerciseName: string) => {
    onChangeConfig((prev) => {
      if (prev.exerciseScope === 'single') {
        return { ...prev, selectedExercises: [exerciseName] };
      }
      const exists = prev.selectedExercises.includes(exerciseName);
      const nextList = exists
        ? prev.selectedExercises.filter((item) => item !== exerciseName)
        : [...prev.selectedExercises, exerciseName];
      return { ...prev, selectedExercises: nextList };
    });
  };

  const rangeOptions: Array<{ id: PdfTimeRange; label: string }> = [
    { id: 'single_set', label: t.pdfRangeSingleSet },
    { id: '1d', label: t.pdfRange1Day },
    { id: '7d', label: t.pdfRange1Week },
    { id: '30d', label: t.pdfRange1Month },
  ];

  const scopeOptions: Array<{ id: PdfExerciseScope; label: string }> = [
    { id: 'all', label: t.pdfScopeAll },
    { id: 'single', label: t.pdfScopeSingle },
    { id: 'multi', label: t.pdfScopeMulti },
  ];

  const activeSingleSet = filteredSets[0] ?? selectedSet;

  return (
    <dialog
      ref={dialogRef}
      className="native-modal-dialog pdf-modal"
      aria-labelledby={titleId}
      {...DIALOG_CLOSEDBY_ANY}
    >
      <div className="card-kicker-row">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              background: 'var(--accent-sky-soft)',
              border: '1px solid var(--accent-sky-border)',
              color: '#7DD3FC',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <FileTextIcon size={18} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#7DD3FC' }}>
              {t.pdfModalKicker}
            </div>
            <h1 id={titleId} className="dialog-heading" style={{ fontSize: '20px' }}>
              {t.pdfModalTitle}
            </h1>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-surface btn-icon-44"
          aria-label={t.cancel}
          onClick={onClose}
        >
          <XIcon size={16} />
        </button>
      </div>

      {/* Time Range Selector: Single Set / 1 Day / 1 Week / 1 Month */}
      <div className="pdf-control-block">
        <span className="pdf-field-label">{t.pdfRangeLabel}</span>
        <div className="pdf-range-grid" role="group" aria-label={t.pdfRangeLabel}>
          {rangeOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-pdf-range={opt.id}
              aria-pressed={config.timeRange === opt.id}
              className={`pdf-seg-btn ${config.timeRange === opt.id ? 'active' : ''}`}
              onClick={() => handleSelectRange(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {config.timeRange === 'single_set' ? (
        workoutHistory.length > 1 && (
          <div className="pdf-control-block">
            <label htmlFor={selectId} className="pdf-field-label">
              {t.pdfModalSelectSet}
            </label>
            <select
              id={selectId}
              className="select-dark"
              value={activeSingleSet.id}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedSetId(nextId);
                onChangeConfig((prev) => ({ ...prev, selectedSetId: nextId }));
              }}
            >
              {workoutHistory.slice(0, 20).map((s) => (
                <option key={s.id} value={s.id}>
                  {language === 'zh-Hant'
                    ? `第 ${s.setNumber} 組 · ${formatShortDate(s.dateIso, s.displayDate, language)} · ${translateExercise(s.exerciseName, language)} (模式 ${s.mode} · ASI ${s.avgAsiPct.toFixed(1)}%)`
                    : `Set #${s.setNumber} · ${s.displayDate} · ${s.exerciseName} (Mode ${s.mode} · ASI ${s.avgAsiPct.toFixed(1)}%)`}
                </option>
              ))}
            </select>
          </div>
        )
      ) : (
        <>
          {/* End / Reference Date Picker + Span Preview */}
          <div className="pdf-control-block">
            <div className="pdf-label-row">
              <label htmlFor={dateInputId} className="pdf-field-label">
                {t.pdfAnchorDateLabel}
              </label>
              {periodBounds && (
                <span className="pdf-span-pill tabular">
                  {periodBounds.startDate === periodBounds.endDate
                    ? formatShortDate(`${periodBounds.endDate}T12:00:00`, periodBounds.endDate, language)
                    : `${formatShortDate(`${periodBounds.startDate}T12:00:00`, periodBounds.startDate, language)} – ${formatShortDate(`${periodBounds.endDate}T12:00:00`, periodBounds.endDate, language)}`}
                </span>
              )}
            </div>
            <div className="pdf-date-row">
              <input
                id={dateInputId}
                type="date"
                className="select-dark pdf-date-input"
                value={config.anchorDate}
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) return;
                  onChangeConfig((prev) => ({ ...prev, anchorDate: val }));
                }}
              />
              {windowSets.length === 0 && config.anchorDate !== latestDateKey && (
                <button
                  type="button"
                  className="btn btn-surface btn-compact"
                  onClick={() =>
                    onChangeConfig((prev) => ({ ...prev, anchorDate: latestDateKey }))
                  }
                >
                  {t.pdfJumpLatestDate}
                </button>
              )}
            </div>
          </div>

          {/* Exercise Scope: All / Single / Series (Multi) */}
          <div className="pdf-control-block">
            <span className="pdf-field-label">{t.pdfExerciseScopeLabel}</span>
            <div className="pdf-scope-grid" role="group" aria-label={t.pdfExerciseScopeLabel}>
              {scopeOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-pdf-scope={opt.id}
                  aria-pressed={config.exerciseScope === opt.id}
                  className={`pdf-seg-btn ${config.exerciseScope === opt.id ? 'active' : ''}`}
                  onClick={() => handleSelectScope(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {config.exerciseScope !== 'all' && availableExercises.length > 0 && (
              <div className="pdf-chip-panel">
                {config.exerciseScope === 'multi' && (
                  <div className="pdf-chip-toolbar">
                    <span className="pdf-field-label">
                      {config.selectedExercises.length} / {availableExercises.length}
                    </span>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        className="btn btn-surface btn-compact"
                        onClick={() =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            selectedExercises: availableExercises,
                          }))
                        }
                      >
                        {t.pdfSelectAllExercises}
                      </button>
                      <button
                        type="button"
                        className="btn btn-surface btn-compact"
                        onClick={() =>
                          onChangeConfig((prev) => ({ ...prev, selectedExercises: [] }))
                        }
                      >
                        {t.pdfClearExercises}
                      </button>
                    </div>
                  </div>
                )}

                <div className="pdf-chip-list">
                  {availableExercises.map((exName) => {
                    const isPicked =
                      config.exerciseScope === 'single'
                        ? config.selectedExercises[0] === exName
                        : config.selectedExercises.includes(exName);
                    const countInWin = windowCountsByExercise.get(exName) ?? 0;
                    return (
                      <button
                        key={exName}
                        type="button"
                        data-pdf-exercise={exName}
                        aria-pressed={isPicked}
                        className={`pdf-ex-chip ${isPicked ? 'active' : ''}`}
                        onClick={() => handleExerciseChipClick(exName)}
                      >
                        <span className="pdf-ex-chip-name">
                          {translateExercise(exName, language)}
                        </span>
                        <span className="pdf-ex-chip-count tabular">
                          {countInWin} {t.setsUnit}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Short-Set (< 4 reps) Filter Toggle */}
      <label
        htmlFor={shortFilterId}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          minHeight: '44px',
          padding: '8px 12px',
          borderRadius: '12px',
          background: 'var(--bg-inset)',
          border: '1px solid var(--border-subtle)',
          cursor: 'pointer',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px', fontSize: 'var(--text-label)', fontWeight: 600, color: 'var(--text-primary)' }}>
          <input
            id={shortFilterId}
            type="checkbox"
            checked={excludeShortSets}
            onChange={(e) => handleToggleShortSets(e.target.checked)}
            style={{ width: '16px', height: '16px', accentColor: 'var(--color-brand)', cursor: 'pointer', flexShrink: 0 }}
          />
          <span>
            {language === 'zh-Hant'
              ? `排除短測試組（< ${MIN_REPORT_SET_REPS} 下）`
              : `Exclude short test sets (< ${MIN_REPORT_SET_REPS} reps)`}
          </span>
        </span>
        {excludeShortSets && excludedShortCount > 0 && (
          <span
            className="tabular"
            style={{
              fontSize: 'var(--text-caption)',
              fontWeight: 700,
              color: 'var(--color-warning-text)',
              whiteSpace: 'nowrap',
            }}
          >
            {language === 'zh-Hant'
              ? `已排除 ${excludedShortCount} 組`
              : `${excludedShortCount} excluded`}
          </span>
        )}
      </label>

      {/* Live Summary / Empty-State Feedback */}
      {filteredSets.length > 0 ? (
        <div
          data-pdf-matched-summary="true"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            padding: '10px 12px',
            borderRadius: '12px',
            background: 'var(--surface-inset)',
            border: '1px solid var(--border-subtle)',
            fontSize: '12px',
          }}
        >
          {config.timeRange === 'single_set' ? (
            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
              {language === 'zh-Hant' ? `第 ${activeSingleSet.setNumber} 組` : `Set #${activeSingleSet.setNumber}`} ·{' '}
              {translateExercise(activeSingleSet.exerciseName, language)} ({activeSingleSet.repsCompleted}{' '}
              {t.repsUnit})
            </span>
          ) : (
            <span className="tabular" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
              {t.pdfMatchedSummaryPrefix}: {summaryStats.sets} {t.setsUnit} · {summaryStats.reps}{' '}
              {t.repsUnit} · {summaryStats.exercises} {t.pdfExercisesUnit}
            </span>
          )}
          <span
            className="tabular"
            style={{
              fontWeight: 800,
              color: summaryStats.avgAsi > 15 ? '#FDA4AF' : '#4ADE80',
            }}
          >
            {t.avgAsiLabel} {summaryStats.avgAsi.toFixed(1)}%
          </span>
        </div>
      ) : (
        <div className="pdf-empty-warn" data-pdf-matched-summary="empty">
          {t.pdfNoMatchedSets}
        </div>
      )}

      <div
        className="pdf-filename-box mono"
        data-pdf-filename-preview="true"
        title={`${pdfFilename}.pdf`}
      >
        {t.pdfFilenameLabel}: {pdfFilename}.pdf
      </div>

      <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
        {t.pdfModalPreviewNote}
      </p>

      <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '2px' }}>
        <button type="button" autoFocus className="btn btn-surface" onClick={onClose}>
          {t.cancel}
        </button>
        <button
          type="button"
          className="btn btn-connect"
          style={{ flex: 1 }}
          disabled={filteredSets.length === 0}
          onClick={() => {
            dialogRef.current?.close();
            onClose();
            exportPdfWithFilename(pdfFilename);
          }}
        >
          <FileTextIcon size={16} />
          <span>{t.pdfModalConfirm}</span>
        </button>
      </div>

      <p style={{ margin: 0, fontSize: 'var(--text-caption)', color: 'var(--text-muted)', lineHeight: 1.4 }}>
        {language === 'zh-Hant'
          ? '提示：若列印預覽仍顯示網址或時間，請於列印視窗取消勾選「頁首與頁尾」。'
          : 'Tip: If print preview still shows a URL or timestamp, uncheck "Headers and footers" in the print dialog.'}
      </p>
    </dialog>
  );
}
