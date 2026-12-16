import { useEffect, useId } from 'react';
import {
  formatShortDate,
  translateExercise,
  TRANSLATIONS,
} from '../i18n/translations';
import type { WorkoutStore } from '../store/useWorkoutStore';
import { buildPdfFilename, exportSetToPdf } from '../utils/pdfExport';
import { FileTextIcon, XIcon } from './Icons';

interface PdfExportModalProps {
  store: WorkoutStore;
  open: boolean;
  onClose: () => void;
}

export function PdfExportModal({ store, open, onClose }: PdfExportModalProps) {
  const { language, workoutHistory, selectedSet, setSelectedSetId } = store;
  const t = TRANSLATIONS[language];
  const selectId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const pdfFilename = buildPdfFilename(selectedSet, language);

  return (
    <div className="pdf-modal-backdrop" onClick={onClose}>
      <div
        className="pdf-modal"
        role="dialog"
        aria-modal="true"
        aria-label={t.pdfModalTitle}
        onClick={(e) => e.stopPropagation()}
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
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#7DD3FC' }}>
                {t.pdfModalKicker}
              </div>
              <div style={{ fontFamily: 'var(--display)', fontSize: '21px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {t.pdfModalTitle}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-surface btn-compact"
            aria-label={t.cancel}
            onClick={onClose}
          >
            <XIcon size={16} />
          </button>
        </div>

        {workoutHistory.length > 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label htmlFor={selectId} style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
              {t.pdfModalSelectSet}
            </label>
            <select
              id={selectId}
              className="select-dark"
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
          </div>
        )}

        <div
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
          <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
            {language === 'zh-Hant' ? `第 ${selectedSet.setNumber} 組` : `Set #${selectedSet.setNumber}`} ·{' '}
            {translateExercise(selectedSet.exerciseName, language)} ({selectedSet.repsCompleted} {t.repsUnit})
          </span>
          <span
            className="tabular"
            style={{
              fontWeight: 800,
              color: selectedSet.avgAsiPct > 15 ? '#FDA4AF' : '#4ADE80',
            }}
          >
            {t.avgAsiLabel} {selectedSet.avgAsiPct.toFixed(1)}%
          </span>
        </div>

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
          <button type="button" className="btn btn-surface" onClick={onClose}>
            {t.cancel}
          </button>
          <button
            type="button"
            className="btn btn-connect"
            style={{ flex: 1 }}
            onClick={() => {
              exportSetToPdf(selectedSet, language);
              onClose();
            }}
          >
            <FileTextIcon size={16} />
            <span>{t.pdfModalConfirm}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
