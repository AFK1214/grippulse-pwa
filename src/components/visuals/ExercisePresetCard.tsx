import { translateExercise, TRANSLATIONS } from '../../i18n/translations';
import type { WorkoutStore } from '../../store/useWorkoutStore';
import { CableIcon, ChevronDownIcon, DumbbellIcon } from '../Icons';
import { ExerciseSilhouetteSvg } from './ExerciseSilhouetteSvg';

interface ExercisePresetCardProps {
  store: WorkoutStore;
  onOpenPresetModal: () => void;
}

export function ExercisePresetCard({
  store,
  onOpenPresetModal,
}: ExercisePresetCardProps) {
  const { language, activeMode, pulleyK, repTarget, selectedPreset, primaryZone } = store;
  const t = TRANSLATIONS[language];
  const isModeB = activeMode === 'B';

  const primaryTitle = translateExercise(selectedPreset.enName, language);
  const secondaryTitle =
    language === 'zh-Hant' ? selectedPreset.enName : selectedPreset.zhName;
  const zoneLabel = primaryZone === 'A' ? t.zoneAPull : t.zoneBPush;

  return (
    <button
      type="button"
      className="preset-hero-card"
      aria-label={t.changeExerciseAria}
      onClick={onOpenPresetModal}
    >
      <ExerciseSilhouetteSvg presetId={selectedPreset.id} size={76} />

      <div style={{ flex: 1, minWidth: 0, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '7px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontFamily: 'var(--display)',
                fontSize: '21px',
                fontWeight: 800,
                color: 'var(--text-primary)',
                lineHeight: 1.15,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {primaryTitle}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>
              {secondaryTitle} · {t.tapToSwitchPreset}
            </div>
          </div>

          <span style={{ color: 'var(--text-muted)', flexShrink: 0, display: 'inline-flex' }}>
            <ChevronDownIcon size={18} />
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span className={`mode-chip ${isModeB ? 'mode-b' : 'mode-a'}`}>
            {isModeB ? <DumbbellIcon size={12} /> : <CableIcon size={12} />}
            <span>{isModeB ? t.modeBPinless : `${t.modeAPinlessNo} · k=${pulleyK}`}</span>
          </span>

          <span className={`zone-hint-pill ${primaryZone === 'A' ? 'zone-a' : 'zone-b'}`}>
            {t.primaryZonePrefix}: {zoneLabel}
          </span>

          <span className="preset-meta-chip tabular">
            {t.targetShort} {repTarget > 0 ? `${repTarget} ${t.repsUnit}` : t.openSetLabel}
          </span>
        </div>
      </div>
    </button>
  );
}
