import { useEffect, useId, useState } from 'react';
import { TRANSLATIONS } from '../../i18n/translations';
import type { WorkoutStore } from '../../store/useWorkoutStore';
import { ChevronDownIcon, RefreshCwIcon } from '../Icons';

const SETUP_GUIDE_SEEN_KEY = 'grippulse_setup_guide_seen_v1';

interface HardwareSetupGuideProps {
  store: WorkoutStore;
}

function markSetupGuideSeen(): void {
  try {
    localStorage.setItem(SETUP_GUIDE_SEEN_KEY, '1');
  } catch {
    // Ignore storage write issues in restricted browsing contexts
  }
}

export function HardwareSetupGuide({ store }: HardwareSetupGuideProps) {
  const { language, activeMode, tareLocked, tareCountdownSec, actions } = store;
  const panelId = useId();
  const [expanded, setExpanded] = useState<boolean>(() => {
    if (tareLocked) return false;
    try {
      return localStorage.getItem(SETUP_GUIDE_SEEN_KEY) !== '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (tareLocked) {
      markSetupGuideSeen();
    }
  }, [tareLocked]);

  const t = TRANSLATIONS[language];
  const isModeB = activeMode === 'B';
  const isTaring = tareCountdownSec !== null;

  const compactStatusLabel = isTaring
    ? language === 'zh-Hant'
      ? `歸零校準中 (${tareCountdownSec.toFixed(1)}s)...`
      : `Taring (${tareCountdownSec.toFixed(1)}s)...`
    : tareLocked
    ? language === 'zh-Hant'
      ? '硬體就緒 · 歸零已鎖定'
      : 'Hardware Ready · Tare Locked'
    : language === 'zh-Hant'
    ? '待校準 · 請靜握 2s 歸零'
    : 'Setup Needed · Hold 2s Tare';

  const compactRetareLabel = isTaring
    ? `${tareCountdownSec.toFixed(1)}s`
    : language === 'zh-Hant'
    ? '重設 2s'
    : 'Re-Tare 2s';

  const handleToggle = () => {
    markSetupGuideSeen();
    setExpanded((prev) => !prev);
  };

  const handleRetare = () => {
    markSetupGuideSeen();
    actions.triggerGripTare();
  };

  return (
    <section
      className={`hw-setup-card ${expanded ? 'is-expanded' : ''}`}
      data-setup-expanded={expanded}
    >
      <div className="hw-setup-bar">
        <button
          type="button"
          className="hw-setup-trigger"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={handleToggle}
        >
          <span
            className={`hw-setup-dot ${!tareLocked || isTaring ? 'warn' : 'ready'}`}
            aria-hidden="true"
          />
          <span className="hw-setup-summary">{compactStatusLabel}</span>
        </button>

        <div className="hw-setup-actions">
          <button
            type="button"
            className="hw-setup-retare-btn"
            disabled={isTaring}
            onClick={handleRetare}
          >
            <RefreshCwIcon size={13} />
            <span className="tabular">{compactRetareLabel}</span>
          </button>

          <button
            type="button"
            className="hw-setup-chevron-btn"
            aria-expanded={expanded}
            aria-controls={panelId}
            aria-label={expanded ? t.setupCollapse : t.setupExpand}
            onClick={handleToggle}
          >
            <span className={`accordion-chevron ${expanded ? 'open' : ''}`}>
              <ChevronDownIcon size={15} />
            </span>
          </button>
        </div>
      </div>

      {expanded && (
        <div id={panelId} className="hw-setup-body disclosure-enter">
          <div className="setup-steps-grid">
            {/* Step 1: Dual-Zone Smart Gym Gloves */}
            <div className="setup-step-tile">
              <svg width="56" height="50" viewBox="0 0 64 56" fill="none" aria-hidden="true">
                {/* Left Glove */}
                <rect
                  x="6"
                  y="16"
                  width="22"
                  height="30"
                  rx="7"
                  fill="var(--bg-surface)"
                  stroke="var(--color-left)"
                  strokeWidth="1.6"
                />
                <path
                  d="M11 16V9M16 15V7M21 15V7M25 16V9"
                  stroke="var(--text-secondary)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                {/* Zone A Finger-Base Pull Highlight */}
                <rect
                  x="9"
                  y="20"
                  width="16"
                  height="7"
                  rx="3"
                  fill="var(--color-brand)"
                  fillOpacity="0.85"
                />
                {/* Zone B Palm-Heel Push Highlight */}
                <rect
                  x="9"
                  y="31"
                  width="16"
                  height="10"
                  rx="4"
                  fill="var(--text-muted)"
                  fillOpacity="0.45"
                />

                {/* Right Glove */}
                <rect
                  x="36"
                  y="16"
                  width="22"
                  height="30"
                  rx="7"
                  fill="var(--bg-surface)"
                  stroke="var(--color-right)"
                  strokeWidth="1.6"
                />
                <path
                  d="M40 16V9M44 15V7M49 15V7M54 16V9"
                  stroke="var(--text-secondary)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <rect
                  x="39"
                  y="20"
                  width="16"
                  height="7"
                  rx="3"
                  fill="var(--color-brand)"
                  fillOpacity="0.85"
                />
                <rect
                  x="39"
                  y="31"
                  width="16"
                  height="10"
                  rx="4"
                  fill="var(--text-muted)"
                  fillOpacity="0.45"
                />
              </svg>
              <div className="setup-step-title">{t.setupStep1Title}</div>
              <div className="setup-step-sub">{t.setupStep1Sub}</div>
            </div>

            {/* Step 2: Smart Laser Pin (or Mode B Pinless Badge) */}
            <div className={`setup-step-tile ${isModeB ? 'is-dimmed' : ''}`}>
              <svg width="56" height="50" viewBox="0 0 64 56" fill="none" aria-hidden="true">
                {/* Weight Stack Plates */}
                <rect
                  x="10"
                  y="10"
                  width="32"
                  height="9"
                  rx="2.5"
                  fill="var(--bg-elevated)"
                  stroke="var(--border-strong)"
                  strokeWidth="1.2"
                />
                <rect
                  x="10"
                  y="22"
                  width="32"
                  height="9"
                  rx="2.5"
                  fill="var(--bg-elevated)"
                  stroke="var(--border-strong)"
                  strokeWidth="1.2"
                />
                <rect
                  x="10"
                  y="34"
                  width="32"
                  height="9"
                  rx="2.5"
                  fill="var(--bg-elevated)"
                  stroke="var(--border-strong)"
                  strokeWidth="1.2"
                />
                {/* Smart Laser Pin inserted */}
                {!isModeB ? (
                  <>
                    <rect x="24" y="25" width="24" height="4" rx="2" fill="var(--color-left)" />
                    <rect
                      x="44"
                      y="20"
                      width="12"
                      height="14"
                      rx="4"
                      fill="var(--bg-surface)"
                      stroke="var(--color-left)"
                      strokeWidth="1.6"
                    />
                    {/* Downward ToF Laser Cone */}
                    <path
                      d="M50 35 L44 50 L56 50 Z"
                      fill="var(--color-brand)"
                      fillOpacity="0.35"
                    />
                    <line
                      x1="50"
                      y1="35"
                      x2="50"
                      y2="50"
                      stroke="var(--color-brand)"
                      strokeWidth="1.6"
                      strokeDasharray="2 2"
                    />
                  </>
                ) : (
                  <g>
                    <line
                      x1="42"
                      y1="14"
                      x2="56"
                      y2="28"
                      stroke="var(--text-muted)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <line
                      x1="56"
                      y1="14"
                      x2="42"
                      y2="28"
                      stroke="var(--text-muted)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </g>
                )}
              </svg>
              <div className="setup-step-title">{t.setupStep2Title}</div>
              <div className={`setup-step-sub ${isModeB ? 'is-mode-b' : ''}`}>
                {isModeB ? t.setupStep2SubModeB : t.setupStep2SubModeA}
              </div>
            </div>

            {/* Step 3: Hold Steady 2s Grip-Tare */}
            <div className="setup-step-tile">
              <svg width="56" height="50" viewBox="0 0 64 56" fill="none" aria-hidden="true">
                {/* Bar */}
                <line
                  x1="6"
                  y1="30"
                  x2="58"
                  y2="30"
                  stroke="var(--text-muted)"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                {/* Dual Hands */}
                <rect
                  x="13"
                  y="23"
                  width="12"
                  height="14"
                  rx="4"
                  fill="var(--color-brand)"
                  fillOpacity="0.88"
                  stroke="var(--color-brand-hover)"
                  strokeWidth="1.4"
                />
                <rect
                  x="39"
                  y="23"
                  width="12"
                  height="14"
                  rx="4"
                  fill="var(--color-brand)"
                  fillOpacity="0.88"
                  stroke="var(--color-brand-hover)"
                  strokeWidth="1.4"
                />
                {/* 2s Timer Pill */}
                <rect
                  x="20"
                  y="6"
                  width="24"
                  height="14"
                  rx="7"
                  fill="var(--bg-surface)"
                  stroke="var(--color-left)"
                  strokeWidth="1.4"
                />
                <text
                  x="32"
                  y="16"
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="800"
                  fill="var(--color-left-text)"
                >
                  {isTaring ? `${tareCountdownSec.toFixed(1)}s` : '2s'}
                </text>
              </svg>
              <div className="setup-step-title">{t.setupStep3Title}</div>
              <div className={`setup-step-sub ${tareLocked ? 'is-locked' : 'is-pending'}`}>
                {isTaring
                  ? `${tareCountdownSec.toFixed(1)}s...`
                  : tareLocked
                  ? t.tareLocked
                  : t.setupStep3Sub}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-surface btn-sm hw-setup-full-retare"
            disabled={isTaring}
            onClick={handleRetare}
          >
            <RefreshCwIcon size={15} />
            <span>
              {isTaring
                ? `${t.holdGripTaring} (${tareCountdownSec.toFixed(1)}s)...`
                : t.setupRetareBtn}
            </span>
          </button>
        </div>
      )}
    </section>
  );
}
