import { useEffect, useMemo, useRef, useState } from 'react';
import { BIOMECHANICS } from '../ble/gattCodec';
import {
  formatSetTimer,
  translateExercise,
  TRANSLATIONS,
} from '../i18n/translations';
import type { WorkoutStore } from '../store/useWorkoutStore';
import { exportSetToPdf } from '../utils/pdfExport';
import {
  ActivityIcon,
  AlertTriangleIcon,
  ArrowRightIcon,
  BatteryIcon,
  BluetoothIcon,
  CableIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  CopyIcon,
  DumbbellIcon,
  ExternalLinkIcon,
  FileTextIcon,
  FlameIcon,
  PauseIcon,
  PlayIcon,
  ShieldCheckIcon,
  SquareIcon,
  TrophyIcon,
  ZapIcon,
} from './Icons';

interface SimpleVisualViewProps {
  store: WorkoutStore;
  onOpenPresetModal: () => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeOpenArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function SimpleVisualView({ store, onOpenPresetModal }: SimpleVisualViewProps) {
  const {
    language,
    bleSupport,
    connectionStatus,
    latestFrame,
    activeMode,
    repTarget,
    exerciseName,
    hudSnapshot,
    justCompletedSetId,
    workoutHistory,
    actions,
  } = store;

  const t = TRANSLATIONS[language];
  const [copyToastVisible, setCopyToastVisible] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const currentHref = typeof window !== 'undefined' ? window.location.href : '';
  const bluefyUrl = currentHref
    ? `bluefy://open?url=${encodeURIComponent(currentHref)}`
    : 'bluefy://';

  const handleCopyHttpsLink = async () => {
    if (!currentHref) return;
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(currentHref);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = currentHref;
        ta.setAttribute('readonly', 'true');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopyToastVisible(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopyToastVisible(false), 2500);
    }
  };

  const isModeB = activeMode === 'B';
  const isStreaming = connectionStatus === 'BLE_LIVE' || connectionStatus === 'SIMULATOR';
  const isConnecting = connectionStatus === 'CONNECTING';

  const fL = latestFrame?.forceLeftN ?? 0;
  const fR = latestFrame?.forceRightN ?? 0;
  const maxF = Math.max(fL, fR);
  const aboveDeadband = isStreaming && maxF >= BIOMECHANICS.FORCE_DEADBAND_N;
  const asiPct = aboveDeadband && latestFrame ? latestFrame.asiPct : 0;

  const isLeftBehind =
    aboveDeadband &&
    (Boolean(latestFrame?.hapticLeft) || asiPct > BIOMECHANICS.ASI_THRESHOLD_PCT);
  const isRightBehind =
    aboveDeadband &&
    (Boolean(latestFrame?.hapticRight) || asiPct < -BIOMECHANICS.ASI_THRESHOLD_PCT);
  const isBalanced = aboveDeadband && !isLeftBehind && !isRightBehind;

  const brakeCue = !isModeB && aboveDeadband && Boolean(latestFrame?.brakeCue);

  const beamAngleDeg = aboveDeadband
    ? Math.max(-13, Math.min(13, (asiPct / 22) * 13))
    : 0;
  const bubbleOffsetX = aboveDeadband
    ? Math.max(-44, Math.min(44, (asiPct / 22) * 44))
    : 0;

  let balanceHeadline = t.readyHeadline;
  let balanceSub = isStreaming ? t.readySubStreaming : t.readySubIdle;
  let balanceColor = '#94A3B8';

  if (isLeftBehind) {
    balanceHeadline = t.leftBehindHeadline;
    balanceSub = t.leftBehindSub;
    balanceColor = '#F43F5E';
  } else if (isRightBehind) {
    balanceHeadline = t.rightBehindHeadline;
    balanceSub = t.rightBehindSub;
    balanceColor = '#F43F5E';
  } else if (isBalanced) {
    balanceHeadline = t.balancedHeadline;
    balanceSub = t.balancedSub;
    balanceColor = '#22C55E';
  }

  // 240° Open Athletic Arc Gauge (150° to 390°)
  const cx = 120;
  const cy = 104;
  const arcR = 76;
  const arcStart = 150;
  const arcEnd = 390;
  const arcLen = ((arcEnd - arcStart) / 360) * 2 * Math.PI * arcR;
  const arcPath = describeOpenArc(cx, cy, arcR, arcStart, arcEnd);
  const progressRatio =
    repTarget > 0
      ? Math.min(1, hudSnapshot.repsCompleted / repTarget)
      : Math.min(1, (hudSnapshot.repsCompleted % 12) / 12);
  const strokeDashoffset = arcLen * (1 - progressRatio);
  const ringGradId =
    isLeftBehind || isRightBehind
      ? 'cockpitGradRose'
      : isBalanced
      ? 'cockpitGradGreen'
      : 'cockpitGradSky';

  const tickMarks = useMemo(() => {
    const items: Array<{ x1: number; y1: number; x2: number; y2: number; major: boolean }> = [];
    const totalTicks = 24;
    for (let i = 0; i <= totalTicks; i++) {
      const deg = arcStart + (i / totalTicks) * (arcEnd - arcStart);
      const major = i % 6 === 0;
      const p1 = polarToCartesian(cx, cy, arcR + 11, deg);
      const p2 = polarToCartesian(cx, cy, arcR + (major ? 18 : 15), deg);
      items.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, major });
    }
    return items;
  }, []);

  const repDisplay = String(hudSnapshot.repsCompleted).padStart(2, '0');
  const targetSubline =
    repTarget > 0
      ? `${t.ofRepsPrefix} ${String(repTarget).padStart(2, '0')} ${t.repsUnit}`
      : t.openSetLabel;

  const phaseLabel =
    hudSnapshot.currentPhase === 'CONCENTRIC'
      ? t.phaseConcentric
      : hudSnapshot.currentPhase === 'ECCENTRIC'
      ? t.phaseEccentric
      : t.phaseIdle;

  // Post-Set Visual Summary + Performance Tier Gamification
  const latestSet =
    (justCompletedSetId
      ? workoutHistory.find((s) => s.id === justCompletedSetId)
      : null) ?? workoutHistory[0];

  const postSetSummary = useMemo(() => {
    if (!latestSet) return null;
    const avgSignedAsi =
      latestSet.reps.length > 0
        ? latestSet.reps.reduce((acc, r) => acc + r.avgAsiPct, 0) / latestSet.reps.length
        : 0;

    let takeaway = t.takeawayGreat;
    if (latestSet.mode === 'A' && latestSet.brakeCueCount > 0) {
      takeaway = t.takeawaySlowDrop;
    } else if (latestSet.executionScorePct < 90) {
      takeaway = avgSignedAsi >= 0 ? t.takeawayFocusLeft : t.takeawayFocusRight;
    }

    const tierLabel =
      latestSet.executionScorePct >= 95
        ? t.tierElite
        : latestSet.executionScorePct >= 88
        ? t.tierSolid
        : t.tierFocus;

    const tierClass =
      latestSet.executionScorePct >= 95
        ? 'elite'
        : latestSet.executionScorePct >= 88
        ? 'solid'
        : 'focus';

    return {
      setNumber: latestSet.setNumber,
      score: latestSet.executionScorePct,
      reps: latestSet.repsCompleted,
      exercise: translateExercise(latestSet.exerciseName, language),
      takeaway,
      tierLabel,
      tierClass,
      isFresh: justCompletedSetId === latestSet.id,
    };
  }, [justCompletedSetId, language, latestSet, t]);

  // Balanced Streak (consecutive most-recent sets with Avg ASI <= 15%)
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

  // Weekly consistency bars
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

  // 3-Node micro battery summary
  const hostBat = latestFrame ? latestFrame.batHostPct : isModeB ? 255 : 92;
  const leftBat = latestFrame ? latestFrame.batLeftPct : 84;
  const rightBat = latestFrame ? latestFrame.batRightPct : 77;
  const miniNodes = [
    { label: t.pinShort, pct: hostBat === 255 ? null : hostBat },
    { label: t.leftGloveShort, pct: leftBat },
    { label: t.rightGloveShort, pct: rightBat },
  ];

  const cockpitStateClass = isLeftBehind || isRightBehind ? 'alert' : isBalanced ? 'balanced' : '';

  const scoreRingR = 19;
  const scoreRingCirc = 2 * Math.PI * scoreRingR;
  const scoreRingOffset = postSetSummary
    ? scoreRingCirc * (1 - Math.max(0, Math.min(100, postSetSummary.score)) / 100)
    : scoreRingCirc;

  return (
    <div className="bento-simple">
      {/* LEFT STAGE: Unified Live OLED Training Cockpit */}
      <section className={`hero-cockpit ${cockpitStateClass}`}>
        <div className="hero-cockpit-led" aria-hidden="true" />

        <div className="card-kicker-row">
          <button
            type="button"
            className="exercise-preset-pill"
            style={{ padding: '4px 10px 4px 5px', minHeight: '40px' }}
            aria-label={t.changeExerciseAria}
            onClick={onOpenPresetModal}
          >
            <span className={`mode-chip ${isModeB ? 'mode-b' : 'mode-a'}`}>
              {isModeB ? <DumbbellIcon size={13} /> : <CableIcon size={13} />}
              <span>{isModeB ? t.modeBSmith : t.modeACable}</span>
            </span>
            <span className="exercise-pill-text">{translateExercise(exerciseName, language)}</span>
            <ChevronDownIcon size={14} />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            <span className="phase-pill">{phaseLabel}</span>
            {hudSnapshot.setActive && (
              <span
                className="mono"
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: '#7DD3FC',
                  padding: '4px 9px',
                  borderRadius: '999px',
                  background: 'var(--accent-sky-soft)',
                  border: '1px solid var(--accent-sky-border)',
                }}
              >
                {formatSetTimer(hudSnapshot.tutSec)}
              </span>
            )}
          </div>
        </div>

        {/* 240° Open OLED Athletic Arc Gauge */}
        <div className="cockpit-gauge-wrap">
          <svg
            width="216"
            height="154"
            viewBox="0 0 240 176"
            role="img"
            aria-label="Workout repetition gauge"
          >
            <defs>
              <linearGradient id="cockpitGradSky" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#6366F1" />
              </linearGradient>
              <linearGradient id="cockpitGradGreen" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#22C55E" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>
              <linearGradient id="cockpitGradRose" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F43F5E" />
                <stop offset="100%" stopColor="#F97316" />
              </linearGradient>
              <filter id="arcGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Calibrated Perimeter Ticks */}
            {tickMarks.map((tk, i) => (
              <line
                key={i}
                x1={tk.x1}
                y1={tk.y1}
                x2={tk.x2}
                y2={tk.y2}
                stroke={tk.major ? 'rgba(248,250,252,0.34)' : 'rgba(148,163,184,0.16)'}
                strokeWidth={tk.major ? '1.6' : '1'}
                strokeLinecap="round"
              />
            ))}

            {/* Background Track Arc */}
            <path
              d={arcPath}
              fill="none"
              stroke="rgba(148, 163, 184, 0.14)"
              strokeWidth="13"
              strokeLinecap="round"
            />

            {/* Active Progress Arc */}
            <path
              d={arcPath}
              fill="none"
              stroke={`url(#${ringGradId})`}
              strokeWidth="13"
              strokeLinecap="round"
              strokeDasharray={arcLen}
              strokeDashoffset={strokeDashoffset}
              filter="url(#arcGlow)"
              style={{ transition: 'stroke-dashoffset 220ms cubic-bezier(0.22, 1, 0.36, 1)' }}
            />

            {/* Giant Condensed Display Rep Numeral */}
            <text
              x={cx}
              y="112"
              textAnchor="middle"
              fontSize="66"
              fontWeight="800"
              fill="#F8FAFC"
              className="display-num"
            >
              {repDisplay}
            </text>

            {/* Target Pill Tag */}
            <rect
              x="74"
              y="131"
              width="92"
              height="24"
              rx="12"
              fill="#1E293B"
              stroke="rgba(148, 163, 184, 0.25)"
            />
            <text
              x={cx}
              y="147"
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="700"
              fill="#CBD5E1"
              className="tabular"
            >
              {targetSubline}
            </text>
          </svg>
        </div>

        <div className="horizon-divider" />

        {/* Integrated Kinetic Balance Horizon */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div className="card-kicker-row">
            <span className="card-kicker">{t.bilateralBalance}</span>
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                color: balanceColor,
                whiteSpace: 'nowrap',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              {isLeftBehind || isRightBehind ? (
                <ZapIcon size={13} />
              ) : isBalanced ? (
                <CheckCircleIcon size={13} />
              ) : null}
              <span>
                {isLeftBehind || isRightBehind
                  ? t.wristCueActive
                  : isBalanced
                  ? t.inZone
                  : t.standby}
              </span>
            </span>
          </div>

          <svg
            viewBox="0 0 340 112"
            style={{ width: '100%', height: 'auto', display: 'block' }}
            role="img"
            aria-label={t.bilateralBalance}
          >
            <defs>
              <radialGradient id="greenOrbGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#22C55E" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#22C55E" stopOpacity="0.1" />
              </radialGradient>
              <radialGradient id="roseOrbGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#F43F5E" stopOpacity="0.1" />
              </radialGradient>
            </defs>

            {/* OLED Horizon Backdrop Track */}
            <rect
              x="66"
              y="32"
              width="208"
              height="52"
              rx="14"
              fill="#020617"
              stroke="rgba(148, 163, 184, 0.14)"
            />

            {/* Center calibrated alignment target window */}
            <rect
              x="146"
              y="10"
              width="48"
              height="12"
              rx="6"
              fill="#0F172A"
              stroke={isBalanced ? '#22C55E' : 'rgba(148,163,184,0.28)'}
            />
            <line x1="170" y1="8" x2="170" y2="25" stroke="rgba(248,250,252,0.45)" strokeWidth="1.2" />

            {/* Tilting Handle Beam */}
            <g
              transform={`rotate(${beamAngleDeg.toFixed(1)} 170 58)`}
              style={{ transition: 'transform 140ms ease-out' }}
            >
              <rect
                x="76"
                y="54"
                width="188"
                height="8"
                rx="4"
                fill="#1E293B"
                stroke="rgba(148, 163, 184, 0.28)"
                strokeWidth="1"
              />
              <rect x="68" y="46" width="10" height="24" rx="4" fill="#334155" />
              <rect x="262" y="46" width="10" height="24" rx="4" fill="#334155" />

              <circle
                cx={170 + bubbleOffsetX}
                cy="58"
                r="15"
                fill={
                  isLeftBehind || isRightBehind
                    ? 'url(#roseOrbGlow)'
                    : isBalanced
                    ? 'url(#greenOrbGlow)'
                    : 'rgba(148,163,184,0.2)'
                }
                style={{ transition: 'cx 140ms ease-out' }}
              />
              <circle
                cx={170 + bubbleOffsetX}
                cy="58"
                r="6.5"
                fill={
                  isLeftBehind || isRightBehind
                    ? '#F43F5E'
                    : isBalanced
                    ? '#22C55E'
                    : '#94A3B8'
                }
                style={{ transition: 'cx 140ms ease-out' }}
              />
            </g>

            {/* Left Glove Indicator */}
            <g className={isLeftBehind ? 'svg-glove-pulse' : undefined}>
              {isLeftBehind && (
                <circle
                  cx="36"
                  cy="58"
                  r="27"
                  fill="rgba(244, 63, 94, 0.16)"
                  stroke="#F43F5E"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
              )}
              <rect
                x="16"
                y="36"
                width="40"
                height="44"
                rx="13"
                fill={isLeftBehind ? 'rgba(244, 63, 94, 0.22)' : '#0F172A'}
                stroke={isLeftBehind ? '#F43F5E' : isBalanced ? '#22C55E' : 'rgba(148,163,184,0.28)'}
                strokeWidth="1.8"
              />
              <path
                d="M25 48v-6M31 46v-7M37 46v-7M43 48v-6"
                stroke={isLeftBehind ? '#FECDD3' : '#CBD5E1'}
                strokeWidth="2.3"
                strokeLinecap="round"
              />
              <text
                x="36"
                y="68"
                textAnchor="middle"
                fontSize="12"
                fontWeight="800"
                fill={isLeftBehind ? '#FECDD3' : '#F8FAFC'}
              >
                {t.gloveLeftShort}
              </text>
            </g>

            {/* Right Glove Indicator */}
            <g className={isRightBehind ? 'svg-glove-pulse' : undefined}>
              {isRightBehind && (
                <circle
                  cx="304"
                  cy="58"
                  r="27"
                  fill="rgba(244, 63, 94, 0.16)"
                  stroke="#F43F5E"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
              )}
              <rect
                x="284"
                y="36"
                width="40"
                height="44"
                rx="13"
                fill={isRightBehind ? 'rgba(244, 63, 94, 0.22)' : '#0F172A'}
                stroke={isRightBehind ? '#F43F5E' : isBalanced ? '#22C55E' : 'rgba(148,163,184,0.28)'}
                strokeWidth="1.8"
              />
              <path
                d="M297 48v-6M303 46v-7M309 46v-7M315 48v-6"
                stroke={isRightBehind ? '#FECDD3' : '#CBD5E1'}
                strokeWidth="2.3"
                strokeLinecap="round"
              />
              <text
                x="304"
                y="68"
                textAnchor="middle"
                fontSize="12"
                fontWeight="800"
                fill={isRightBehind ? '#FECDD3' : '#F8FAFC'}
              >
                {t.gloveRightShort}
              </text>
            </g>
          </svg>

          <div className="coaching-pill">
            <div className="coaching-headline-row" style={{ color: balanceColor }}>
              {isLeftBehind || isRightBehind ? (
                <ZapIcon size={18} />
              ) : isBalanced ? (
                <CheckCircleIcon size={18} />
              ) : (
                <ActivityIcon size={17} />
              )}
              <div className="coaching-headline">{balanceHeadline}</div>
            </div>
            <div className="coaching-sub">{balanceSub}</div>
          </div>

          {isModeB && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                padding: '9px 12px',
                borderRadius: '12px',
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
          )}
        </div>

        {/* Cockpit Action Dock (Sticky Bottom on Mobile, Clean Inline Footer on Desktop) */}
        <div className="cockpit-actions">
          {connectionStatus === 'DISCONNECTED' ? (
            <>
              <div className="cockpit-btn-row">
                {bleSupport.isSupported ? (
                  <button
                    type="button"
                    className="btn btn-pill-lg btn-connect"
                    onClick={() => void actions.connectBle()}
                    disabled={isConnecting}
                  >
                    <BluetoothIcon size={18} />
                    <span>{isConnecting ? t.scanningGripPulse : t.connectGripPulse}</span>
                  </button>
                ) : bleSupport.isIos ? (
                  <a
                    href={bluefyUrl}
                    className="btn btn-pill-lg btn-connect"
                    style={{ textDecoration: 'none' }}
                  >
                    <ExternalLinkIcon size={18} />
                    <span>{t.openInBluefyConnect}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    className="btn btn-pill-lg btn-connect"
                    onClick={() => store.setDrawerOpen(true)}
                  >
                    <BluetoothIcon size={18} />
                    <span>{t.connectGripPulse}</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                className="subtle-link-btn"
                onClick={actions.startDemoWorkout}
              >
                <span>{t.tryDemoWorkout}</span>
                <ArrowRightIcon size={15} />
              </button>
            </>
          ) : !hudSnapshot.setActive ? (
            <div className="cockpit-btn-row">
              <button
                type="button"
                className="btn btn-pill-lg btn-start"
                onClick={actions.startTrainingSet}
              >
                <PlayIcon size={17} />
                <span>{t.startSet}</span>
              </button>
            </div>
          ) : (
            <div className="cockpit-btn-row">
              <button
                type="button"
                className="btn btn-surface"
                style={{ minHeight: '50px', borderRadius: '999px', padding: '0 18px' }}
                onClick={actions.pauseResumeSet}
              >
                {hudSnapshot.isPaused ? <PlayIcon size={16} /> : <PauseIcon size={16} />}
                <span>{hudSnapshot.isPaused ? t.resumeSet : t.pauseSet}</span>
              </button>
              <button
                type="button"
                className="btn btn-pill-lg btn-finish"
                onClick={actions.endSetAndAnalyze}
              >
                <SquareIcon size={16} />
                <span>{t.finishSet}</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* RIGHT COLUMN: Asymmetric OLED Bento Stack */}
      <div className="bento-simple-side">
        {/* iOS Safari / Unsupported WebBLE Handoff Card */}
        {!bleSupport.isSupported && connectionStatus === 'DISCONNECTED' && (
          <div className="compat-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#FECDD3' }}>
              <AlertTriangleIcon size={17} />
              <span>{bleSupport.isIos ? t.iosHandoffTitle : t.browserHandoffTitle}</span>
            </div>
            <div>{bleSupport.isIos ? t.iosHandoffDesc : t.browserHandoffDesc}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {bleSupport.isIos && (
                <a href={bluefyUrl} className="btn btn-start btn-sm" style={{ textDecoration: 'none' }}>
                  <ExternalLinkIcon size={15} />
                  <span>{t.openInBluefy}</span>
                </a>
              )}
              <button
                type="button"
                className="btn btn-surface btn-sm"
                onClick={() => void handleCopyHttpsLink()}
              >
                {copyToastVisible ? <CheckCircleIcon size={15} /> : <CopyIcon size={15} />}
                <span>{copyToastVisible ? t.linkCopiedShort : t.copyHttpsLink}</span>
              </button>
            </div>
            {copyToastVisible && (
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#86EFAC' }}>
                {t.linkCopiedToast}
              </div>
            )}
          </div>
        )}

        {/* Kinetic Eccentric Tempo Light-Bar (Mode A ONLY — STRICTLY HIDDEN in Mode B) */}
        {!isModeB && (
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
                  color: brakeCue ? 'var(--accent-orange)' : 'var(--accent-green)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                {brakeCue ? <AlertTriangleIcon size={13} /> : <CheckCircleIcon size={13} />}
                <span>{brakeCue ? t.brakeAlert : t.smooth}</span>
              </span>
            </div>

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
                color: brakeCue ? '#FDBA74' : '#86EFAC',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              {brakeCue ? <AlertTriangleIcon size={16} /> : <CheckCircleIcon size={16} />}
              <span>{brakeCue ? t.loweringTooFastMsg : t.controlledTempoOk}</span>
            </div>
          </section>
        )}

        {/* 2-Up Gamified Bento Mini-Cards */}
        <div className="bento-mini-2">
          {/* Mini-Card 1: Performance Tier Medal + Score Ring + 1-Tap PDF */}
          <section
            className="bento-card"
            style={{
              padding: '14px',
              gap: '10px',
              borderColor: postSetSummary?.isFresh ? 'var(--accent-green-border)' : 'var(--border-subtle)',
            }}
          >
            <div className="card-kicker-row">
              <span className="card-kicker">
                {postSetSummary?.isFresh ? t.setComplete : t.latestSetRecap}
              </span>
              {latestSet && (
                <button
                  type="button"
                  className="btn btn-surface btn-compact"
                  onClick={() => {
                    store.setSelectedSetId(latestSet.id);
                    exportSetToPdf(latestSet, language);
                  }}
                >
                  <FileTextIcon size={12} />
                  <span>{t.exportPdfShort}</span>
                </button>
              )}
            </div>
            {postSetSummary ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true" style={{ flexShrink: 0 }}>
                    <circle
                      cx="24"
                      cy="24"
                      r={scoreRingR}
                      fill="none"
                      stroke="rgba(148, 163, 184, 0.16)"
                      strokeWidth="4.5"
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r={scoreRingR}
                      fill="none"
                      stroke={postSetSummary.score >= 88 ? '#22C55E' : '#F97316'}
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={scoreRingCirc}
                      strokeDashoffset={scoreRingOffset}
                      transform="rotate(-90 24 24)"
                    />
                    <text
                      x="24"
                      y="28"
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="800"
                      fill="#F8FAFC"
                      className="display-num"
                    >
                      {postSetSummary.score}%
                    </text>
                  </svg>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                    <span className={`tier-pill ${postSetSummary.tierClass}`}>
                      <TrophyIcon size={12} />
                      <span>{postSetSummary.tierLabel}</span>
                    </span>
                    <div
                      style={{
                        fontSize: '11.5px',
                        fontWeight: 600,
                        color: 'var(--text-secondary)',
                        lineHeight: 1.35,
                      }}
                    >
                      {postSetSummary.takeaway}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>—</div>
            )}
          </section>

          {/* Mini-Card 2: Hardware Readiness */}
          <section className="bento-card" style={{ padding: '14px', gap: '10px' }}>
            <div className="card-kicker-row">
              <span className="card-kicker">
                <BatteryIcon size={13} />
                <span>{t.gearStatus}</span>
              </span>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: isStreaming ? 'var(--accent-green)' : 'var(--text-muted)',
                  whiteSpace: 'nowrap',
                }}
              >
                {isStreaming
                  ? isModeB
                    ? t.gearModeBReady
                    : t.gearAllReady
                  : t.gearStandby}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {miniNodes.map((node) => {
                const isLow = node.pct !== null && node.pct <= BIOMECHANICS.LOW_BAT_THRESHOLD_PCT;
                return (
                  <div
                    key={node.label}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '3px',
                      opacity: node.pct === null ? 0.48 : 1,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: '11.5px',
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: 'var(--text-secondary)',
                          fontWeight: 600,
                        }}
                      >
                        <span
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: 999,
                            background:
                              node.pct === null
                                ? '#475569'
                                : isLow
                                ? 'var(--accent-orange)'
                                : 'var(--accent-green)',
                          }}
                        />
                        {node.label}
                      </span>
                      <span
                        className="tabular"
                        style={{
                          fontWeight: 700,
                          color:
                            node.pct === null
                              ? 'var(--text-muted)'
                              : isLow
                              ? '#FDBA74'
                              : 'var(--text-primary)',
                        }}
                      >
                        {node.pct === null ? '—' : `${node.pct}%`}
                      </span>
                    </div>
                    {node.pct !== null && (
                      <div
                        style={{
                          height: '4px',
                          borderRadius: '999px',
                          background: 'rgba(148, 163, 184, 0.14)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${Math.max(4, Math.min(100, node.pct))}%`,
                            height: '100%',
                            borderRadius: '999px',
                            background: isLow ? 'var(--accent-orange)' : 'var(--accent-green)',
                          }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Weekly Rhythm & Balanced Streak Card */}
        <section className="bento-card">
          <div className="card-kicker-row" style={{ flexWrap: 'wrap' }}>
            <span className="card-kicker">{t.weeklyConsistency}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="streak-pill tabular">
                <FlameIcon size={12} />
                <span>
                  {t.streakLabel}: {balancedStreak} {t.streakUnit}
                </span>
              </span>
              <span className="tabular" style={{ fontSize: '11.5px', color: '#86EFAC', fontWeight: 700 }}>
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

          {postSetSummary && (
            <div
              style={{
                fontSize: '12px',
                color: 'var(--text-muted)',
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: '10px',
                display: 'flex',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <span>
                {language === 'zh-Hant'
                  ? `第 ${postSetSummary.setNumber} 組 · ${postSetSummary.exercise}`
                  : `Set #${postSetSummary.setNumber} · ${postSetSummary.exercise}`}
              </span>
              <span className="tabular" style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>
                {postSetSummary.reps} {t.repsUnit}
              </span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
