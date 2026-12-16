import { useState } from 'react';
import { TRANSLATIONS } from '../../i18n/translations';
import type { WorkoutStore } from '../../store/useWorkoutStore';
import { ChevronDownIcon, RefreshCwIcon, ShieldCheckIcon } from '../Icons';

interface HardwareSetupGuideProps {
  store: WorkoutStore;
}

export function HardwareSetupGuide({ store }: HardwareSetupGuideProps) {
  const { language, activeMode, tareLocked, tareCountdownSec, actions } = store;
  const [expanded, setExpanded] = useState(true);
  const t = TRANSLATIONS[language];
  const isModeB = activeMode === 'B';

  return (
    <section className="bento-card" style={{ padding: '16px 18px', gap: '12px' }}>
      <div className="card-kicker-row">
        <span className="card-kicker">
          <ShieldCheckIcon size={15} />
          <span>{t.setupGuideTitle}</span>
        </span>

        <button
          type="button"
          className="btn btn-surface btn-compact"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
        >
          <span>{expanded ? t.setupCollapse : t.setupExpand}</span>
          <span className={`accordion-chevron ${expanded ? 'open' : ''}`}>
            <ChevronDownIcon size={14} />
          </span>
        </button>
      </div>

      {expanded && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="setup-steps-grid">
            {/* Step 1: Dual-Zone Smart Gym Gloves */}
            <div className="setup-step-tile">
              <svg width="56" height="50" viewBox="0 0 64 56" fill="none" aria-hidden="true">
                {/* Left Glove */}
                <rect x="6" y="16" width="22" height="30" rx="7" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.6" />
                <path d="M11 16V9M16 15V7M21 15V7M25 16V9" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" />
                {/* Zone A Finger-Base Pull Highlight (Green) */}
                <rect x="9" y="20" width="16" height="7" rx="3" fill="#10B981" fillOpacity="0.85" />
                {/* Zone B Palm-Heel Push Highlight (Indigo) */}
                <rect x="9" y="31" width="16" height="10" rx="4" fill="#818CF8" fillOpacity="0.8" />

                {/* Right Glove */}
                <rect x="36" y="16" width="22" height="30" rx="7" fill="#0F172A" stroke="#F97316" strokeWidth="1.6" />
                <path d="M40 16V9M44 15V7M49 15V7M54 16V9" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" />
                <rect x="39" y="20" width="16" height="7" rx="3" fill="#10B981" fillOpacity="0.85" />
                <rect x="39" y="31" width="16" height="10" rx="4" fill="#818CF8" fillOpacity="0.8" />
              </svg>
              <div className="setup-step-title">{t.setupStep1Title}</div>
              <div className="setup-step-sub">{t.setupStep1Sub}</div>
            </div>

            {/* Step 2: Smart Laser Pin (or Mode B Pinless Badge) */}
            <div className="setup-step-tile" style={{ opacity: isModeB ? 0.72 : 1 }}>
              <svg width="56" height="50" viewBox="0 0 64 56" fill="none" aria-hidden="true">
                {/* Weight Stack Plates */}
                <rect x="10" y="10" width="32" height="9" rx="2.5" fill="#1E293B" stroke="#475569" strokeWidth="1.2" />
                <rect x="10" y="22" width="32" height="9" rx="2.5" fill="#1E293B" stroke="#475569" strokeWidth="1.2" />
                <rect x="10" y="34" width="32" height="9" rx="2.5" fill="#1E293B" stroke="#475569" strokeWidth="1.2" />
                {/* Smart Laser Pin inserted */}
                {!isModeB ? (
                  <>
                    <rect x="24" y="25" width="24" height="4" rx="2" fill="#38BDF8" />
                    <rect x="44" y="20" width="12" height="14" rx="4" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.6" />
                    {/* Downward ToF Laser Cone */}
                    <path d="M50 35 L44 50 L56 50 Z" fill="#10B981" fillOpacity="0.35" />
                    <line x1="50" y1="35" x2="50" y2="50" stroke="#10B981" strokeWidth="1.6" strokeDasharray="2 2" />
                  </>
                ) : (
                  <g>
                    <line x1="42" y1="14" x2="56" y2="28" stroke="#A78BFA" strokeWidth="2.5" strokeLinecap="round" />
                    <line x1="56" y1="14" x2="42" y2="28" stroke="#A78BFA" strokeWidth="2.5" strokeLinecap="round" />
                  </g>
                )}
              </svg>
              <div className="setup-step-title">{t.setupStep2Title}</div>
              <div
                className="setup-step-sub"
                style={{ color: isModeB ? '#DDD6FE' : 'var(--text-muted)', fontWeight: isModeB ? 700 : 500 }}
              >
                {isModeB ? t.setupStep2SubModeB : t.setupStep2SubModeA}
              </div>
            </div>

            {/* Step 3: Hold Steady 2s Grip-Tare */}
            <div className="setup-step-tile">
              <svg width="56" height="50" viewBox="0 0 64 56" fill="none" aria-hidden="true">
                {/* Bar */}
                <line x1="6" y1="30" x2="58" y2="30" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" />
                {/* Dual Hands */}
                <rect x="13" y="23" width="12" height="14" rx="4" fill="#10B981" fillOpacity="0.88" stroke="#34D399" strokeWidth="1.4" />
                <rect x="39" y="23" width="12" height="14" rx="4" fill="#10B981" fillOpacity="0.88" stroke="#34D399" strokeWidth="1.4" />
                {/* 2s Timer Pill */}
                <rect x="20" y="6" width="24" height="14" rx="7" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.4" />
                <text x="32" y="16" textAnchor="middle" fontSize="9" fontWeight="800" fill="#7DD3FC">
                  {tareCountdownSec !== null ? `${tareCountdownSec.toFixed(1)}s` : '2s'}
                </text>
              </svg>
              <div className="setup-step-title">{t.setupStep3Title}</div>
              <div
                className="setup-step-sub"
                style={{ color: tareLocked ? '#86EFAC' : '#FDBA74' }}
              >
                {tareCountdownSec !== null
                  ? `${tareCountdownSec.toFixed(1)}s...`
                  : tareLocked
                  ? t.tareLocked
                  : t.setupStep3Sub}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-surface btn-sm"
            style={{ width: '100%' }}
            disabled={tareCountdownSec !== null}
            onClick={actions.triggerGripTare}
          >
            <RefreshCwIcon size={15} />
            <span>
              {tareCountdownSec !== null
                ? `${t.holdGripTaring} (${tareCountdownSec.toFixed(1)}s)...`
                : t.setupRetareBtn}
            </span>
          </button>
        </div>
      )}
    </section>
  );
}
