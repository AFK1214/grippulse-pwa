import { useId, useRef } from 'react';
import {
  MODE_A_PRESETS,
  MODE_B_PRESETS,
  type ExercisePreset,
} from '../data/exercisePresets';
import { DIALOG_CLOSEDBY_ANY, useModalDialog } from '../hooks/useModalDialog';
import { TRANSLATIONS } from '../i18n/translations';
import type { WorkoutStore } from '../store/useWorkoutStore';
import {
  CableIcon,
  CheckCircleIcon,
  DumbbellIcon,
  ShieldCheckIcon,
  XIcon,
} from './Icons';

interface ExercisePresetModalProps {
  store: WorkoutStore;
  open: boolean;
  onClose: () => void;
}

export function ExercisePresetModal({
  store,
  open,
  onClose,
}: ExercisePresetModalProps) {
  const { language, selectedPreset, actions } = store;
  const t = TRANSLATIONS[language];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useModalDialog(dialogRef, open, onClose);

  const renderPresetButton = (preset: ExercisePreset) => {
    const isSelected = preset.id === selectedPreset.id;
    const primaryTitle = language === 'zh-Hant' ? preset.zhName : preset.enName;
    const secondaryTitle = language === 'zh-Hant' ? preset.enName : preset.zhName;
    const zoneLabel = preset.primaryZone === 'A' ? t.zoneAPull : t.zoneBPush;

    return (
      <button
        key={preset.id}
        type="button"
        data-preset-id={preset.id}
        className={`preset-item-btn ${isSelected ? 'active' : ''}`}
        onClick={() => {
          actions.selectExercisePreset(preset.id);
          onClose();
        }}
      >
        <div style={{ minWidth: 0, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {primaryTitle}
            </span>
            <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: 500 }}>
              {secondaryTitle}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {preset.mode === 'A' && (
              <span className="preset-meta-chip sky">
                k={preset.defaultPulleyK}
              </span>
            )}
            <span className={`preset-meta-chip ${preset.primaryZone === 'A' ? 'green' : 'violet'}`}>
              {zoneLabel}
            </span>
            <span className="preset-meta-chip tabular">
              {t.targetShort} {preset.defaultReps} {t.repsUnit}
            </span>
          </div>
        </div>

        <span
          style={{
            color: isSelected ? '#4ADE80' : 'rgba(148, 163, 184, 0.35)',
            flexShrink: 0,
            display: 'inline-flex',
          }}
        >
          <CheckCircleIcon size={18} />
        </span>
      </button>
    );
  };

  return (
    <dialog
      ref={dialogRef}
      className="native-modal-dialog preset-modal"
      aria-labelledby={titleId}
      {...DIALOG_CLOSEDBY_ANY}
    >
      <div className="preset-modal-header">
        <div>
          <div
            style={{
              fontSize: '11px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              color: '#7DD3FC',
            }}
          >
            {t.presetModalKicker}
          </div>
          <h1
            id={titleId}
            className="dialog-heading"
            style={{
              fontSize: '22px',
              marginTop: '2px',
            }}
          >
            {t.presetModalTitle}
          </h1>
        </div>

        <button
          type="button"
          autoFocus
          className="btn btn-surface btn-icon-44"
          aria-label={t.cancel}
          onClick={onClose}
        >
          <XIcon size={16} />
        </button>
      </div>

      <div className="preset-modal-body">
        {/* Group 1: Mode A (Pin-Loaded Cable Machines) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className="preset-group-header">
            <h2 style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#7DD3FC', fontSize: '12.5px', fontWeight: 700 }}>
              <CableIcon size={14} />
              <span>{t.presetGroupModeA}</span>
            </h2>
            <span className="mode-chip mode-a">{t.presetGroupModeASub}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {MODE_A_PRESETS.map(renderPresetButton)}
          </div>
        </div>

        {/* Group 2: Mode B (Smith Machine / Free Weights) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className="preset-group-header">
            <h2 style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#DDD6FE', fontSize: '12.5px', fontWeight: 700 }}>
              <DumbbellIcon size={14} />
              <span>{t.presetGroupModeB}</span>
            </h2>
            <span className="mode-chip mode-b">{t.presetGroupModeBSub}</span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              padding: '9px 12px',
              borderRadius: '11px',
              background: 'var(--accent-violet-soft)',
              border: '1px solid var(--accent-violet-border)',
              fontSize: '11.5px',
              color: '#DDD6FE',
              lineHeight: 1.45,
            }}
          >
            <ShieldCheckIcon size={15} />
            <span>{t.modeBNotice}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {MODE_B_PRESETS.map(renderPresetButton)}
          </div>
        </div>
      </div>
    </dialog>
  );
}
