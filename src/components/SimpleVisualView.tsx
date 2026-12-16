import { useEffect, useMemo, useRef, useState } from 'react';
import { BIOMECHANICS } from '../ble/gattCodec';
import {
  formatSetTimer,
  translateExercise,
  TRANSLATIONS,
} from '../i18n/translations';
import type { WorkoutStore } from '../store/useWorkoutStore';
import { exportSetToPdf } from '../utils/pdfExport';

interface SimpleVisualViewProps {
  store: WorkoutStore;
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

export function SimpleVisualView({ store }: SimpleVisualViewProps) {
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
  let balanceColor = '#94a3b8';

  if (isLeftBehind) {
    balanceHeadline = t.leftBehindHeadline;
    balanceSub = t.leftBehindSub;
    balanceColor = '#ff4d6d';
  } else if (isRightBehind) {
    balanceHeadline = t.rightBehindHeadline;
    balanceSub = t.rightBehindSub;
    balanceColor = '#ff4d6d';
  } else if (isBalanced) {
    balanceHeadline = t.balancedHeadline;
    balanceSub = t.balancedSub;
    balanceColor = '#00e5a0';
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
      ? 'cockpitGradCoral'
      : isBalanced
      ? 'cockpitGradVolt'
      : 'cockpitGradCyan';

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

  // Post-Set Visual Summary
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

    return {
      setNumber: latestSet.setNumber,
      score: latestSet.executionScorePct,
      reps: latestSet.repsCompleted,
      exercise: translateExercise(latestSet.exerciseName, language),
      takeaway,
      isFresh: justCompletedSetId === latestSet.id,
    };
  }, [justCompletedSetId, language, latestSet, t]);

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

  return (
    <div className="bento-simple">
      {/* LEFT STAGE: Unified Live Training Cockpit */}
      <section className={`hero-cockpit ${cockpitStateClass}`}>
        <div className="card-kicker-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <span className={`mode-chip ${isModeB ? 'mode-b' : 'mode-a'}`}>
              {isModeB ? t.modeBSmith : t.modeACable}
            </span>
            <span
              style={{
                fontSize: '13px',
                fontWeight: 700,
                color: 'var(--text-secondary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {translateExercise(exerciseName, language)}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            <span className="phase-pill">{phaseLabel}</span>
            {hudSnapshot.setActive && (
              <span
                className="tabular"
                style={{
                  fontSize: '11.5px',
                  fontWeight: 800,
                  color: 'var(--cyan)',
                  padding: '4px 9px',
                  borderRadius: '999px',
                  background: 'var(--cyan-soft)',
                  border: '1px solid var(--cyan-border)',
                }}
              >
                {formatSetTimer(hudSnapshot.tutSec)}
              </span>
            )}
          </div>
        </div>

        {/* 240° Open Athletic Arc Gauge (Mobile Above-the-Fold Tuned) */}
        <div className="cockpit-gauge-wrap">
          <svg
            width="206"
            height="150"
            viewBox="0 0 240 176"
            role="img"
            aria-label="Workout repetition gauge"
          >
            <defs>
              <linearGradient id="cockpitGradCyan" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#22d3ee" />
                <stop offset="100%" stopColor="#3b82f6" />
              </linearGradient>
              <linearGradient id="cockpitGradVolt" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#00e5a0" />
                <stop offset="100%" stopColor="#22d3ee" />
              </linearGradient>
              <linearGradient id="cockpitGradCoral" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ff4d6d" />
                <stop offset="100%" stopColor="#ffb020" />
              </linearGradient>
            </defs>

            {/* Calibrated Watch-Style Perimeter Ticks */}
            {tickMarks.map((tk, i) => (
              <line
                key={i}
                x1={tk.x1}
                y1={tk.y1}
                x2={tk.x2}
                y2={tk.y2}
                stroke={tk.major ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.1)'}
                strokeWidth={tk.major ? '1.6' : '1'}
                strokeLinecap="round"
              />
            ))}

            {/* Background Track Arc */}
            <path
              d={arcPath}
              fill="none"
              stroke="rgba(255,255,255,0.07)"
              strokeWidth="13"
              strokeLinecap="round"
            />

            {/* Luminous Active Progress Arc */}
            <path
              d={arcPath}
              fill="none"
              stroke={`url(#${ringGradId})`}
              strokeWidth="13"
              strokeLinecap="round"
              strokeDasharray={arcLen}
              strokeDashoffset={strokeDashoffset}
              style={{ transition: 'stroke-dashoffset 220ms cubic-bezier(0.22, 1, 0.36, 1)' }}
            />

            {/* Giant Display Rep Numeral */}
            <text
              x={cx}
              y="112"
              textAnchor="middle"
              fontSize="60"
              fontWeight="700"
              fill="#eef2f8"
              className="display-num"
            >
              {repDisplay}
            </text>

            {/* Target Pill Tag */}
            <rect
              x="76"
              y="132"
              width="88"
              height="24"
              rx="12"
              fill="rgba(255,255,255,0.06)"
              stroke="rgba(255,255,255,0.1)"
            />
            <text
              x={cx}
              y="148"
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="700"
              fill="#9fb0cc"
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
            <span style={{ fontSize: '11.5px', fontWeight: 700, color: balanceColor, whiteSpace: 'nowrap' }}>
              {isLeftBehind || isRightBehind
                ? t.wristCueActive
                : isBalanced
                ? t.inZone
                : t.standby}
            </span>
          </div>

          <svg
            viewBox="0 0 340 112"
            style={{ width: '100%', height: 'auto', display: 'block' }}
            role="img"
            aria-label={t.bilateralBalance}
          >
            <defs>
              <radialGradient id="voltOrbGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#00e5a0" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#00e5a0" stopOpacity="0.12" />
              </radialGradient>
              <radialGradient id="coralOrbGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ff4d6d" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#ff4d6d" stopOpacity="0.12" />
              </radialGradient>
            </defs>

            {/* Center calibrated alignment window */}
            <rect
              x="146"
              y="10"
              width="48"
              height="12"
              rx="6"
              fill="rgba(255,255,255,0.04)"
              stroke="rgba(255,255,255,0.12)"
            />
            <line x1="170" y1="8" x2="170" y2="25" stroke="rgba(255,255,255,0.25)" strokeWidth="1.2" />

            {/* Tilting Handle Beam */}
            <g
              transform={`rotate(${beamAngleDeg.toFixed(1)} 170 58)`}
              style={{ transition: 'transform 140ms ease-out' }}
            >
              <rect
                x="72"
                y="54"
                width="196"
                height="8"
                rx="4"
                fill="#242e45"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="1"
              />
              <rect x="64" y="46" width="10" height="24" rx="4" fill="#3a4a6b" />
              <rect x="266" y="46" width="10" height="24" rx="4" fill="#3a4a6b" />

              <circle
                cx={170 + bubbleOffsetX}
                cy="58"
                r="15"
                fill={
                  isLeftBehind || isRightBehind
                    ? 'url(#coralOrbGlow)'
                    : isBalanced
                    ? 'url(#voltOrbGlow)'
                    : 'rgba(148,163,184,0.22)'
                }
                style={{ transition: 'cx 140ms ease-out' }}
              />
              <circle
                cx={170 + bubbleOffsetX}
                cy="58"
                r="6.5"
                fill={
                  isLeftBehind || isRightBehind
                    ? '#ff4d6d'
                    : isBalanced
                    ? '#00e5a0'
                    : '#94a3b8'
                }
                style={{ transition: 'cx 140ms ease-out' }}
              />
            </g>

            {/* Left Glove Indicator */}
            <g className={isLeftBehind ? 'svg-glove-pulse' : undefined}>
              {isLeftBehind && (
                <circle
                  cx="38"
                  cy="58"
                  r="27"
                  fill="rgba(255, 77, 109, 0.16)"
                  stroke="#ff4d6d"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
              )}
              <rect
                x="18"
                y="36"
                width="40"
                height="44"
                rx="14"
                fill={isLeftBehind ? 'rgba(255, 77, 109, 0.25)' : '#171f31'}
                stroke={isLeftBehind ? '#ff4d6d' : isBalanced ? '#00e5a0' : 'rgba(255,255,255,0.16)'}
                strokeWidth="1.8"
              />
              <path
                d="M27 48v-6M33 46v-7M39 46v-7M45 48v-6"
                stroke={isLeftBehind ? '#fecdd3' : '#cbd5e1'}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <text
                x="38"
                y="68"
                textAnchor="middle"
                fontSize="12"
                fontWeight="900"
                fill={isLeftBehind ? '#fecdd3' : '#eef2f8'}
              >
                {t.gloveLeftShort}
              </text>
            </g>

            {/* Right Glove Indicator */}
            <g className={isRightBehind ? 'svg-glove-pulse' : undefined}>
              {isRightBehind && (
                <circle
                  cx="302"
                  cy="58"
                  r="27"
                  fill="rgba(255, 77, 109, 0.16)"
                  stroke="#ff4d6d"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
              )}
              <rect
                x="282"
                y="36"
                width="40"
                height="44"
                rx="14"
                fill={isRightBehind ? 'rgba(255, 77, 109, 0.25)' : '#171f31'}
                stroke={isRightBehind ? '#ff4d6d' : isBalanced ? '#00e5a0' : 'rgba(255,255,255,0.16)'}
                strokeWidth="1.8"
              />
              <path
                d="M295 48v-6M301 46v-7M307 46v-7M313 48v-6"
                stroke={isRightBehind ? '#fecdd3' : '#cbd5e1'}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <text
                x="302"
                y="68"
                textAnchor="middle"
                fontSize="12"
                fontWeight="900"
                fill={isRightBehind ? '#fecdd3' : '#eef2f8'}
              >
                {t.gloveRightShort}
              </text>
            </g>
          </svg>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <div className="coaching-headline" style={{ color: balanceColor }}>
              {balanceHeadline}
            </div>
            <div className="coaching-sub">{balanceSub}</div>
          </div>
        </div>

        {/* Cockpit Action Row (Embedded on Desktop, Sticky Dock on Mobile) */}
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
                    {isConnecting ? t.scanningGripPulse : t.connectGripPulse}
                  </button>
                ) : bleSupport.isIos ? (
                  <a
                    href={bluefyUrl}
                    className="btn btn-pill-lg btn-connect"
                    style={{ textDecoration: 'none' }}
                  >
                    {t.openInBluefyConnect}
                  </a>
                ) : (
                  <button
                    type="button"
                    className="btn btn-pill-lg btn-connect"
                    onClick={() => store.setDrawerOpen(true)}
                  >
                    {t.connectGripPulse}
                  </button>
                )}
              </div>
              <button
                type="button"
                className="subtle-link-btn"
                onClick={actions.startDemoWorkout}
              >
                {t.tryDemoWorkout}
              </button>
            </>
          ) : !hudSnapshot.setActive ? (
            <div className="cockpit-btn-row">
              <button
                type="button"
                className="btn btn-pill-lg btn-start"
                onClick={actions.startTrainingSet}
              >
                {t.startSet}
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
                {hudSnapshot.isPaused ? t.resumeSet : t.pauseSet}
              </button>
              <button
                type="button"
                className="btn btn-pill-lg btn-finish"
                onClick={actions.endSetAndAnalyze}
              >
                {t.finishSet}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* RIGHT COLUMN: Asymmetric Bento Stack */}
      <div className="bento-simple-side">
        {/* iOS Safari / Unsupported WebBLE Handoff Card */}
        {!bleSupport.isSupported && connectionStatus === 'DISCONNECTED' && (
          <div className="compat-card">
            <div style={{ fontWeight: 800, color: '#fde2e4' }}>
              {bleSupport.isIos ? t.iosHandoffTitle : t.browserHandoffTitle}
            </div>
            <div>{bleSupport.isIos ? t.iosHandoffDesc : t.browserHandoffDesc}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {bleSupport.isIos && (
                <a href={bluefyUrl} className="btn btn-start btn-sm" style={{ textDecoration: 'none' }}>
                  {t.openInBluefy}
                </a>
              )}
              <button
                type="button"
                className="btn btn-surface btn-sm"
                onClick={() => void handleCopyHttpsLink()}
              >
                {copyToastVisible ? t.linkCopiedShort : t.copyHttpsLink}
              </button>
            </div>
            {copyToastVisible && (
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#6ee7b7' }}>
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
              borderColor: brakeCue ? 'var(--amber-border)' : 'var(--border-subtle)',
            }}
          >
            <div className="card-kicker-row">
              <span className="card-kicker">{t.loweringTempo}</span>
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: brakeCue ? 'var(--amber)' : 'var(--volt)',
                }}
              >
                {brakeCue ? t.brakeAlert : t.smooth}
              </span>
            </div>

            <div className="tempo-lightbar">
              <div className="tempo-segment">
                <div
                  className={`tempo-bar ${
                    aboveDeadband && !brakeCue && hudSnapshot.currentPhase === 'CONCENTRIC'
                      ? 'active-volt'
                      : ''
                  }`}
                />
                <span className="tempo-seg-lbl">{t.tempoLift}</span>
              </div>
              <div className="tempo-segment">
                <div
                  className={`tempo-bar ${
                    !brakeCue && (aboveDeadband || !isStreaming) ? 'active-volt' : ''
                  }`}
                />
                <span className="tempo-seg-lbl">{t.tempoControlled}</span>
              </div>
              <div className="tempo-segment">
                <div className={`tempo-bar ${brakeCue ? 'active-amber' : ''}`} />
                <span className="tempo-seg-lbl">{t.tempoTooFast}</span>
              </div>
            </div>

            <div
              className="coaching-headline"
              style={{
                fontSize: '15px',
                color: brakeCue ? 'var(--amber)' : 'var(--volt)',
              }}
            >
              {brakeCue ? t.loweringTooFastMsg : t.controlledTempoOk}
            </div>
          </section>
        )}

        {/* 2-Up Bento Mini-Cards */}
        <div className="bento-mini-2">
          {/* Mini-Card 1: Set Quality Medal + 1-Tap PDF */}
          <section
            className="bento-card"
            style={{
              padding: '15px',
              gap: '8px',
              borderColor: postSetSummary?.isFresh ? 'var(--volt-border)' : 'var(--border-subtle)',
            }}
          >
            <div className="card-kicker-row">
              <span className="card-kicker">
                {postSetSummary?.isFresh ? t.setComplete : t.latestSetRecap}
              </span>
              {latestSet && (
                <button
                  type="button"
                  className="btn btn-surface"
                  style={{
                    minHeight: '24px',
                    padding: '2px 8px',
                    fontSize: '10px',
                    borderRadius: '999px',
                  }}
                  onClick={() => {
                    store.setSelectedSetId(latestSet.id);
                    exportSetToPdf(latestSet, language);
                  }}
                >
                  {t.exportPdfShort}
                </button>
              )}
            </div>
            {postSetSummary ? (
              <>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                  <span
                    className="display-num"
                    style={{
                      fontSize: '30px',
                      fontWeight: 700,
                      color: postSetSummary.score >= 90 ? 'var(--volt)' : 'var(--amber)',
                    }}
                  >
                    {postSetSummary.score}%
                  </span>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 700 }}>
                    ★
                  </span>
                </div>
                <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)', lineHeight: 1.35 }}>
                  {postSetSummary.takeaway}
                </div>
              </>
            ) : (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>—</div>
            )}
          </section>

          {/* Mini-Card 2: Hardware Readiness */}
          <section className="bento-card" style={{ padding: '16px', gap: '10px' }}>
            <div className="card-kicker-row">
              <span className="card-kicker">{t.gearStatus}</span>
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  color: isStreaming ? 'var(--volt)' : 'var(--text-muted)',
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

            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              {miniNodes.map((node) => {
                const isLow = node.pct !== null && node.pct <= BIOMECHANICS.LOW_BAT_THRESHOLD_PCT;
                return (
                  <div
                    key={node.label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '11.5px',
                      opacity: node.pct === null ? 0.45 : 1,
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: 999,
                          background:
                            node.pct === null
                              ? '#475569'
                              : isLow
                              ? 'var(--amber)'
                              : 'var(--volt)',
                        }}
                      />
                      {node.label}
                    </span>
                    <span
                      className="tabular"
                      style={{
                        fontWeight: 700,
                        color: node.pct === null ? 'var(--text-muted)' : isLow ? 'var(--amber)' : 'var(--text-primary)',
                      }}
                    >
                      {node.pct === null ? '—' : `${node.pct}%`}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Weekly Rhythm & Consistency Card */}
        <section className="bento-card">
          <div className="card-kicker-row">
            <span className="card-kicker">{t.weeklyConsistency}</span>
            <span className="tabular" style={{ fontSize: '11.5px', color: 'var(--volt)', fontWeight: 700 }}>
              {workoutHistory.length} {t.setsLoggedSuffix}
            </span>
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
                <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)' }}>
                  {day.label}
                </span>
              </div>
            ))}
          </div>

          {postSetSummary && (
            <div
              style={{
                fontSize: '11.5px',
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
