import { BIOMECHANICS } from '../../ble/gattCodec';
import { TRANSLATIONS } from '../../i18n/translations';
import type { WorkoutStore } from '../../store/useWorkoutStore';
import { AlertTriangleIcon, CheckCircleIcon } from '../Icons';

interface EccentricTempoGraphicProps {
  store: WorkoutStore;
}

export function EccentricTempoGraphic({ store }: EccentricTempoGraphicProps) {
  const { language, connectionStatus, latestFrame, activeMode, hudSnapshot } = store;

  // Mode-Honest Rule: Strictly hide in Mode B
  if (activeMode === 'B') return null;

  const t = TRANSLATIONS[language];
  const isStreaming = connectionStatus === 'BLE_LIVE' || connectionStatus === 'SIMULATOR';

  const fL = latestFrame?.forceLeftN ?? 0;
  const fR = latestFrame?.forceRightN ?? 0;
  const aboveDeadband = isStreaming && Math.max(fL, fR) >= BIOMECHANICS.FORCE_DEADBAND_N;
  const brakeCue = aboveDeadband && Boolean(latestFrame?.brakeCue);
  const heightMm = latestFrame?.heightMm ?? 0;
  const stackOffsetPx = Math.round(Math.min(1, heightMm / 550) * 26);

  return (
    <section
      className="bento-card"
      style={{
        borderColor: brakeCue ? 'var(--accent-orange-border)' : 'var(--border-subtle)',
      }}
    >
      <div className="card-kicker-row">
        <span className="card-kicker">{t.loweringTempo}</span>
        <span
          style={{
            fontSize: '11.5px',
            fontWeight: 700,
            color: brakeCue ? 'var(--accent-orange)' : '#10B981',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
          }}
        >
          {brakeCue ? <AlertTriangleIcon size={13} /> : <CheckCircleIcon size={13} />}
          <span>{brakeCue ? t.brakeAlert : t.smooth}</span>
        </span>
      </div>

      <div className="tempo-visual-grid">
        {/* Inline Cable Stack Pulley SVG */}
        <svg
          width="74"
          height="74"
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          style={{
            background: '#020617',
            borderRadius: '14px',
            border: '1px solid rgba(148, 163, 184, 0.16)',
            flexShrink: 0,
          }}
        >
          {/* Pulley Wheel & Cable */}
          <circle cx="40" cy="14" r="7" fill="#1E293B" stroke="#38BDF8" strokeWidth="2" />
          <line x1="40" y1="21" x2="40" y2={42 - stackOffsetPx} stroke="#38BDF8" strokeWidth="2" />
          {/* Moving Stack Plates */}
          <g transform={`translate(0, ${-stackOffsetPx})`} style={{ transition: 'transform 100ms ease-out' }}>
            <rect
              x="22"
              y="42"
              width="36"
              height="8"
              rx="2.5"
              fill={brakeCue ? '#F59E0B' : '#10B981'}
            />
            <rect x="22" y="52" width="36" height="8" rx="2.5" fill="#1E293B" stroke="#475569" strokeWidth="1.2" />
            <rect x="22" y="62" width="36" height="8" rx="2.5" fill="#1E293B" stroke="#475569" strokeWidth="1.2" />
          </g>
        </svg>

        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '10px', justifyContent: 'center' }}>
          <div className="tempo-lightbar">
            <div className="tempo-segment">
              <div
                className={`tempo-bar ${
                  aboveDeadband && !brakeCue && hudSnapshot.currentPhase === 'CONCENTRIC'
                    ? 'active-green'
                    : ''
                }`}
              />
              <span className="tempo-seg-lbl">{t.tempoLift}</span>
            </div>
            <div className="tempo-segment">
              <div
                className={`tempo-bar ${
                  !brakeCue && (aboveDeadband || !isStreaming) ? 'active-green' : ''
                }`}
              />
              <span className="tempo-seg-lbl">{t.tempoControlled}</span>
            </div>
            <div className="tempo-segment">
              <div className={`tempo-bar ${brakeCue ? 'active-orange' : ''}`} />
              <span className="tempo-seg-lbl">{t.tempoTooFast}</span>
            </div>
          </div>

          <div
            className="coaching-headline"
            style={{
              fontSize: '17px',
              textAlign: 'left',
              color: brakeCue ? '#FDBA74' : '#86EFAC',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {brakeCue ? <AlertTriangleIcon size={16} /> : <CheckCircleIcon size={16} />}
            <span>{brakeCue ? t.tempoFastAlertTitle : t.tempoStableTitle}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
