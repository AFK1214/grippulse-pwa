import { useEffect, useMemo, useRef, useState } from 'react';
import { BIOMECHANICS } from '../ble/gattCodec';
import { toVectorExerciseId } from '../data/exercisePresets';
import {
  formatSetTimer,
  translateExercise,
  TRANSLATIONS,
} from '../i18n/translations';
import type { WorkoutStore } from '../store/useWorkoutStore';
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  BluetoothIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClockIcon,
  CopyIcon,
  ExternalLinkIcon,
  FileTextIcon,
  PauseIcon,
  PlayIcon,
  ShieldCheckIcon,
  SquareIcon,
  TrophyIcon,
  ZapIcon,
} from './Icons';
import { ExerciseVectorGraphic } from './ExerciseVectorGraphic';
import { EccentricTempoGraphic } from './visuals/EccentricTempoGraphic';
import { ExercisePresetCard } from './visuals/ExercisePresetCard';
import { HardwareSetupGuide } from './visuals/HardwareSetupGuide';
import { HumanBalanceAvatar } from './visuals/HumanBalanceAvatar';
import { WheelPicker, type WheelPickerOption } from './WheelPicker';

interface LiveTrainingTabProps {
  store: WorkoutStore;
  onOpenPresetModal: () => void;
  onOpenPdfModal: (presetSetId?: string) => void;
  onFinishToAnalytics: () => void;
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

export function LiveTrainingTab({
  store,
  onOpenPresetModal,
  onOpenPdfModal,
  onFinishToAnalytics,
}: LiveTrainingTabProps) {
  const {
    language,
    viewMode,
    bleSupport,
    connectionStatus,
    latestFrame,
    activeMode,
    pulleyK,
    primaryZone,
    selectedPreset,
    tLeadSec,
    setTarget,
    completedSessionSets,
    restDurationSec,
    restStatus,
    restRemainingSec,
    restTotalSec,
    repTarget,
    hudSnapshot,
    justCompletedSetId,
    workoutHistory,
    selectedSet,
    actions,
  } = store;

  const t = TRANSLATIONS[language];
  const [showAdvDist, setShowAdvDist] = useState(false);
  const [showAdvKinematics, setShowAdvKinematics] = useState(false);
  const [copyToastVisible, setCopyToastVisible] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const restMins = Math.floor(restDurationSec / 60);
  const restSecs = restDurationSec % 60;

  const repOptions = useMemo<WheelPickerOption[]>(() => {
    const items: WheelPickerOption[] = [{ value: 0, label: t.openPlanShort }];
    for (let n = 1; n <= 30; n += 1) {
      items.push({
        value: n,
        label: String(n),
        unit: language === 'zh-Hant' ? t.repsUnit : undefined,
      });
    }
    return items;
  }, [language, t.openPlanShort, t.repsUnit]);

  const minOptions = useMemo<WheelPickerOption[]>(
    () =>
      Array.from({ length: 11 }, (_, m) => ({
        value: m,
        label: String(m),
        unit: language === 'zh-Hant' ? t.restMinUnit : 'm',
      })),
    [language, t.restMinUnit]
  );

  const secOptions = useMemo<WheelPickerOption[]>(
    () =>
      Array.from({ length: 60 }, (_, s) => ({
        value: s,
        label: String(s).padStart(2, '0'),
        unit: language === 'zh-Hant' ? t.restSecUnit : 's',
      })),
    [language, t.restSecUnit]
  );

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
  const totalF = fL + fR;
  const maxF = Math.max(fL, fR);
  const aboveDeadband = isStreaming && maxF >= BIOMECHANICS.FORCE_DEADBAND_N;
  const asiPct = aboveDeadband && latestFrame ? latestFrame.asiPct : 0;
  const absAsi = Math.abs(asiPct);
  const asiAlert = aboveDeadband && absAsi > BIOMECHANICS.ASI_THRESHOLD_PCT;
  const hapticLeft =
    aboveDeadband && (Boolean(latestFrame?.hapticLeft) || asiPct > BIOMECHANICS.ASI_THRESHOLD_PCT);
  const hapticRight =
    aboveDeadband && (Boolean(latestFrame?.hapticRight) || asiPct < -BIOMECHANICS.ASI_THRESHOLD_PCT);
  const isBalanced = aboveDeadband && !hapticLeft && !hapticRight;

  const leftSharePct = totalF > 0.1 ? (fL / totalF) * 100 : 50;
  const rightSharePct = 100 - leftSharePct;
  const zoneAPullPct =
    primaryZone === 'A'
      ? Math.round(74 + (hudSnapshot.currentPhase === 'CONCENTRIC' ? 6 : 0))
      : Math.round(24 + Math.min(8, totalF / 35));
  const zoneBPushPct = 100 - zoneAPullPct;

  const effPulleyK = latestFrame?.pulleyK ?? pulleyK;
  const velStackMs = latestFrame ? latestFrame.velStackMms / 1000 : 0;
  const velHandleMs = velStackMs * effPulleyK;
  const heightMm = latestFrame?.heightMm ?? 0;
  const heightPct = Math.max(4, Math.min(100, Math.round((heightMm / 600) * 100)));
  const pRelLeft = Math.round(Math.abs(fL * velHandleMs));
  const pRelRight = Math.round(Math.abs(fR * velHandleMs));
  const brakeActive = !isModeB && aboveDeadband && Boolean(latestFrame?.brakeCue);

  // 240° Open Athletic Arc Gauge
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
    hapticLeft || hapticRight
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
      ? `/ ${String(repTarget).padStart(2, '0')} ${t.repsUnit}`
      : t.openSetLabel;

  const activeSetNumber = workoutHistory.length + 1;
  const roundComplete =
    setTarget > 0 && completedSessionSets >= setTarget && !hudSnapshot.setActive;
  const displaySetInRound = roundComplete ? setTarget : completedSessionSets + 1;

  const setPrefixText =
    setTarget > 0
      ? language === 'zh-Hant'
        ? `第 ${displaySetInRound} / ${setTarget} 組`
        : `Set ${displaySetInRound} / ${setTarget}`
      : language === 'zh-Hant'
      ? `第 ${activeSetNumber} 組`
      : `Set #${activeSetNumber}`;

  const setStatusText = hudSnapshot.setActive
    ? hudSnapshot.isPaused
      ? `${setPrefixText} · ${t.setStatusPaused}`
      : `${setPrefixText} · ${t.setStatusActive}`
    : `${setPrefixText} · ${t.setStatusReady}`;

  const phaseLabel =
    hudSnapshot.currentPhase === 'CONCENTRIC'
      ? t.phaseConcentric
      : hudSnapshot.currentPhase === 'ECCENTRIC'
      ? t.phaseEccentric
      : t.phaseIdle;

  // Latest Completed Set Recap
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

  const scoreRingR = 19;
  const scoreRingCirc = 2 * Math.PI * scoreRingR;
  const scoreRingOffset = postSetSummary
    ? scoreRingCirc * (1 - Math.max(0, Math.min(100, postSetSummary.score)) / 100)
    : scoreRingCirc;

  const cockpitStateClass = hapticLeft || hapticRight ? 'alert' : isBalanced ? 'balanced' : '';

  const renderPrimaryCta = () => (
    <div className="live-cta-bar">
      {!hudSnapshot.setActive && roundComplete && (
        <div className="round-complete-strip" role="status" aria-live="polite">
          <TrophyIcon size={14} />
          <span>
            {t.roundCompleteBadge} ({setTarget}/{setTarget})
          </span>
        </div>
      )}

      {!hudSnapshot.setActive && restStatus !== 'IDLE' && (
        <div
          className={`rest-timer-bar ${restStatus === 'DONE' ? 'done' : ''}`}
          role="status"
          aria-live={restStatus === 'DONE' ? 'polite' : 'off'}
          data-rest-timer={restStatus}
        >
          {restStatus === 'COUNTING' ? (
            <>
              <div className="rest-timer-top">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '12.5px', fontWeight: 700, color: '#7DD3FC' }}>
                  <ClockIcon size={15} />
                  <span>{t.restCountdownLabel}</span>
                  <strong className="mono" style={{ fontSize: '16px', color: 'var(--text-primary)' }}>
                    {formatSetTimer(restRemainingSec)}
                  </strong>
                </span>
                <div className="rest-timer-actions">
                  <button
                    type="button"
                    className="btn btn-surface btn-compact"
                    disabled={restRemainingSec <= 0}
                    onClick={() => actions.adjustRestTimer(-15)}
                  >
                    {t.restMinus15}
                  </button>
                  <button
                    type="button"
                    className="btn btn-surface btn-compact"
                    disabled={restRemainingSec >= 600}
                    onClick={() => actions.adjustRestTimer(15)}
                  >
                    {t.restPlus15}
                  </button>
                  <button
                    type="button"
                    className="btn btn-surface btn-compact"
                    onClick={actions.skipRestTimer}
                  >
                    {t.restSkip}
                  </button>
                </div>
              </div>
              <div className="rest-progress-track">
                <div
                  className="rest-progress-fill"
                  style={{
                    transform: `scaleX(${
                      restTotalSec > 0
                        ? Math.max(0, Math.min(1, restRemainingSec / restTotalSec)).toFixed(4)
                        : '0'
                    })`,
                  }}
                />
              </div>
            </>
          ) : (
            <div className="rest-timer-top">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '12.5px', fontWeight: 700, color: '#86EFAC' }}>
                <CheckCircleIcon size={15} />
                <span>{t.restDoneMsg}</span>
              </span>
              <button
                type="button"
                className="btn btn-surface btn-compact"
                onClick={actions.skipRestTimer}
              >
                {t.restDismiss}
              </button>
            </div>
          )}
        </div>
      )}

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
                <span>{isConnecting ? t.scanningGripPulse : t.connectBleBtn}</span>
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
                <span>{t.connectBleBtn}</span>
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
            <span>{roundComplete ? t.startNewRound : t.startSet}</span>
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
            onClick={() => {
              actions.endSetAndAnalyze();
              onFinishToAnalytics();
            }}
          >
            <SquareIcon size={16} />
            <span>{t.finishSetAndAnalyze}</span>
          </button>
        </div>
      )}
    </div>
  );

  const renderPlanControls = () => (
    <div className="plan-controls-strip" data-plan-controls="true">
      <div className="plan-sets-row">
        <span className="plan-stepper-lbl">{t.planSetsLabel}</span>
        <div className="plan-stepper-ctrl">
          <button
            type="button"
            className="stepper-btn"
            aria-label={t.decreaseSetsAria}
            disabled={setTarget <= 0}
            onClick={() => actions.setSetTarget(setTarget <= 0 ? 0 : setTarget - 1)}
          >
            −
          </button>
          <span className="plan-stepper-val tabular" data-plan-sets-value="true">
            {setTarget > 0 ? `${setTarget} ${t.setsUnit}` : t.openPlanShort}
          </span>
          <button
            type="button"
            className="stepper-btn"
            aria-label={t.increaseSetsAria}
            disabled={setTarget >= 12}
            onClick={() => actions.setSetTarget(Math.min(12, setTarget + 1))}
          >
            +
          </button>
        </div>
      </div>

      <div className="wheel-deck">
        <div className="wheel-group-box">
          <div className="wheel-group-head">
            <span className="plan-stepper-lbl">{t.planRepsLabel}</span>
            <span className="wheel-group-val tabular" data-plan-reps-value="true">
              {repTarget > 0
                ? language === 'zh-Hant'
                  ? `${repTarget} ${t.repsUnit}`
                  : String(repTarget)
                : t.openPlanShort}
            </span>
          </div>
          <WheelPicker
            options={repOptions}
            value={repTarget}
            onChange={actions.setRepTarget}
            ariaLabel={t.planRepsLabel}
            testId="reps"
          />
        </div>

        <div className="wheel-group-box">
          <div className="wheel-group-head">
            <span className="plan-rest-lbl">
              <ClockIcon size={12} />
              <span>{t.planRestLabel}</span>
            </span>
            <span
              className="wheel-group-val mono"
              data-plan-rest-value="true"
              style={{ color: restDurationSec === 0 ? '#94A3B8' : '#7DD3FC' }}
            >
              {restDurationSec === 0 ? t.restOffShort : formatSetTimer(restDurationSec)}
            </span>
          </div>

          <div className="wheel-dual-stage">
            <div className="wheel-selection-band" aria-hidden="true" />
            <WheelPicker
              options={minOptions}
              value={restMins}
              onChange={(newMin) => {
                const nextTotal = newMin >= 10 ? 600 : newMin * 60 + restSecs;
                actions.setRestDurationSec(nextTotal);
              }}
              ariaLabel={t.restMinutesLabel}
              showSelectionBand={false}
              testId="rest-min"
            />
            <span className="wheel-colon" aria-hidden="true">
              :
            </span>
            <WheelPicker
              options={secOptions}
              value={restMins >= 10 ? 0 : restSecs}
              disabled={restMins >= 10}
              onChange={(newSec) => {
                actions.setRestDurationSec(Math.min(600, restMins * 60 + newSec));
              }}
              ariaLabel={t.restSecondsLabel}
              showSelectionBand={false}
              testId="rest-sec"
            />
          </div>
        </div>
      </div>

      <div className="plan-rest-row">
        <span
          className="plan-rest-hint"
          style={restMins >= 10 ? { color: '#FDBA74', fontWeight: 700 } : undefined}
        >
          {restMins >= 10 ? t.restMaxLockedNote : t.wheelSwipeHint}
        </span>
        <div className="plan-rest-pills" role="group" aria-label={t.planRestLabel}>
          {[0, 60, 90, 120].map((sec) => (
            <button
              key={sec}
              type="button"
              aria-pressed={restDurationSec === sec}
              className={`rest-preset-pill tabular ${restDurationSec === sec ? 'active' : ''}`}
              onClick={() => actions.setRestDurationSec(sec)}
            >
              {sec === 0 ? t.restOffShort : `${sec}s`}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="tab-stack">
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
            <div role="status" aria-live="polite" style={{ fontSize: '11.5px', fontWeight: 700, color: '#86EFAC' }}>
              {t.linkCopiedToast}
            </div>
          )}
        </div>
      )}

      {/* Top Interactive Exercise Card + 3-Step Hardware Setup Guide */}
      <div className="live-top-grid">
        <ExercisePresetCard store={store} onOpenPresetModal={onOpenPresetModal} />
        <HardwareSetupGuide store={store} />
      </div>

      {/* =====================================================================
          VIEW A: SIMPLE VISUAL MODE (Circular Ring, Human Avatar, Cable Tempo)
          ===================================================================== */}
      {viewMode === 'simple' ? (
        <div className="bento-simple">
          {/* Hero Rep Ring Card */}
          <section className={`hero-cockpit ${cockpitStateClass}`}>
            <div className="hero-cockpit-led" aria-hidden="true" />

            <div className="card-kicker-row">
              <h2 className="card-kicker">{setStatusText}</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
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

            <div className="cockpit-gauge-wrap">
              <svg
                width="222"
                height="160"
                viewBox="0 0 240 176"
                role="img"
                aria-label={`${t.repGaugeAria}: ${hudSnapshot.repsCompleted}`}
              >
                <defs>
                  <linearGradient id="cockpitGradSky" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#6366F1" />
                  </linearGradient>
                  <linearGradient id="cockpitGradGreen" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="100%" stopColor="#38BDF8" />
                  </linearGradient>
                  <linearGradient id="cockpitGradRose" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#F43F5E" />
                    <stop offset="100%" stopColor="#F59E0B" />
                  </linearGradient>
                </defs>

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

                <path
                  d={arcPath}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.14)"
                  strokeWidth="13"
                  strokeLinecap="round"
                />

                <path
                  d={arcPath}
                  fill="none"
                  stroke={`url(#${ringGradId})`}
                  strokeOpacity="0.22"
                  strokeWidth="20"
                  strokeLinecap="round"
                  strokeDasharray={arcLen}
                  strokeDashoffset={strokeDashoffset}
                  style={{ transition: 'stroke-dashoffset 220ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />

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

            {!hudSnapshot.setActive && renderPlanControls()}

            {renderPrimaryCta()}
          </section>

          {/* Right Column: Dynamic Human Avatar + Eccentric Tempo + Quick Recap */}
          <div className="bento-simple-side">
            <HumanBalanceAvatar store={store} />

            {/* Mode A ONLY: Hidden automatically in Mode B */}
            <EccentricTempoGraphic store={store} />

            {postSetSummary && (
              <section
                className="bento-card"
                style={{
                  padding: '16px 18px',
                  gap: '10px',
                  borderColor: postSetSummary.isFresh ? 'var(--accent-green-border)' : 'var(--border-subtle)',
                }}
              >
                <div className="card-kicker-row">
                  <h2 className="card-kicker">
                    {postSetSummary.isFresh ? t.setComplete : t.latestSetRecap}
                  </h2>
                  <button
                    type="button"
                    className="btn btn-surface btn-compact"
                    onClick={() => {
                      store.setSelectedSetId(latestSet.id);
                      onOpenPdfModal(latestSet.id);
                    }}
                  >
                    <FileTextIcon size={12} />
                    <span>{t.exportPdfShort}</span>
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true" style={{ flexShrink: 0 }}>
                    <circle cx="24" cy="24" r={scoreRingR} fill="none" stroke="rgba(148, 163, 184, 0.16)" strokeWidth="4.5" />
                    <circle
                      cx="24"
                      cy="24"
                      r={scoreRingR}
                      fill="none"
                      stroke={postSetSummary.score >= 88 ? '#10B981' : '#F59E0B'}
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={scoreRingCirc}
                      strokeDashoffset={scoreRingOffset}
                      transform="rotate(-90 24 24)"
                    />
                    <text x="24" y="28" textAnchor="middle" fontSize="12" fontWeight="800" fill="#F8FAFC" className="display-num">
                      {postSetSummary.score}%
                    </text>
                  </svg>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span className={`tier-pill ${postSetSummary.tierClass}`}>
                        <TrophyIcon size={12} />
                        <span>{postSetSummary.tierLabel}</span>
                      </span>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>
                        {postSetSummary.exercise} · {postSetSummary.reps} {t.repsUnit}
                      </span>
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      {postSetSummary.takeaway}
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      ) : (
        /* ===================================================================
           VIEW B: DETAILED DATA MODE (Quantitative Cards + Collapsible Params)
           =================================================================== */
        <div className="bento-detailed">
          {!hudSnapshot.setActive && (
            <section className="bento-card span-12">
              <div className="card-kicker-row">
                <h2 className="card-kicker">{t.planCardHeading}</h2>
                <span className="phase-pill tabular">{setStatusText}</span>
              </div>
              {renderPlanControls()}
            </section>
          )}

          <section className={`bento-card ${isModeB ? 'span-12' : 'span-7'}`}>
            <div className="card-kicker-row" style={{ flexWrap: 'wrap' }}>
              <h2 className="card-kicker">{t.bilateralForceHeading}</h2>
              <span className={`zone-hint-pill ${primaryZone === 'A' ? 'zone-a' : 'zone-b'}`}>
                {t.primaryZonePrefix}: {primaryZone === 'A' ? t.zoneAPull : t.zoneBPush}
              </span>
            </div>

            <ExerciseVectorGraphic
              exerciseId={toVectorExerciseId(selectedPreset.id)}
              exerciseName={translateExercise(selectedPreset.enName, language)}
              mode={activeMode}
              primaryZone={primaryZone}
              forceLeftN={fL}
              forceRightN={fR}
              asiPct={asiPct}
              language={language}
            />

            <div className="metric-grid-3">
              <div className="stat-tile">
                <span className="stat-lbl">{t.leftForce}</span>
                <span className="stat-val" style={{ color: '#38BDF8' }}>
                  {fL.toFixed(1)}{' '}
                  <span style={{ fontSize: '13px', fontWeight: 600 }}>N</span>
                </span>
              </div>

              <div className="stat-tile">
                <span className="stat-lbl">{t.rightForce}</span>
                <span className="stat-val" style={{ color: '#FB923C' }}>
                  {fR.toFixed(1)}{' '}
                  <span style={{ fontSize: '13px', fontWeight: 600 }}>N</span>
                </span>
              </div>

              <div className={`stat-tile ${asiAlert ? 'alert' : ''}`}>
                <span className="stat-lbl">{t.signedAsi}</span>
                <span
                  className="stat-val"
                  style={{ color: asiAlert ? '#FDA4AF' : '#4ADE80' }}
                >
                  {asiPct > 0 ? `+${asiPct.toFixed(1)}%` : `${asiPct.toFixed(1)}%`}
                </span>
              </div>
            </div>

            {(hapticLeft || hapticRight) && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: '12px',
                  background: 'var(--accent-rose-soft)',
                  border: '1px solid var(--accent-rose-border)',
                  color: '#FECDD3',
                  fontSize: '12px',
                  fontWeight: 700,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <ZapIcon size={14} />
                  <span>{t.hapticTriggeredBanner}</span>
                </span>
                <span>{hapticLeft ? t.hapticLeftBadge : t.hapticRightBadge}</span>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              <div
                className="tabular"
                style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700 }}
              >
                <span style={{ color: '#38BDF8' }}>
                  {language === 'zh-Hant' ? '左' : 'L'} {leftSharePct.toFixed(1)}%
                </span>
                <span style={{ color: 'var(--text-muted)' }}>{t.limit15Label}</span>
                <span style={{ color: '#FB923C' }}>
                  {language === 'zh-Hant' ? '右' : 'R'} {rightSharePct.toFixed(1)}%
                </span>
              </div>
              <div className="balance-bar-track">
                <div
                  className="balance-left"
                  style={{ transform: `scaleX(${Math.max(0, Math.min(1, leftSharePct / 100)).toFixed(4)})` }}
                />
                <div className="limit-tick" style={{ left: '45.95%' }} />
                <div className="limit-tick" style={{ left: '54.05%' }} />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              <div
                className="tabular"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '12px',
                  fontWeight: 600,
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ color: '#4ADE80' }}>
                  {t.zoneAPull}: {zoneAPullPct}%
                </span>
                <span style={{ color: '#A5B4FC' }}>
                  {t.zoneBPush}: {zoneBPushPct}%
                </span>
              </div>
              <div className="zone-bar-track">
                <div
                  className="zone-left"
                  style={{ transform: `scaleX(${Math.max(0, Math.min(1, zoneAPullPct / 100)).toFixed(4)})` }}
                />
              </div>
            </div>

            <button
              type="button"
              className="accordion-toggle"
              aria-expanded={showAdvDist}
              onClick={() => setShowAdvDist((prev) => !prev)}
            >
              <span>{showAdvDist ? t.collapseAdvParams : t.expandAdvParams}</span>
              <span className={`accordion-chevron ${showAdvDist ? 'open' : ''}`}>
                <ChevronDownIcon size={16} />
              </span>
            </button>

            {showAdvDist && (
              <div className="accordion-panel">
                <div className="tabular" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: 700 }}>{t.totalForceLabel}</span>
                  <strong style={{ color: 'var(--text-primary)' }}>{totalF.toFixed(1)} N</strong>
                </div>
                <div className="tabular" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: 700 }}>{t.repsUnit}</span>
                  <strong style={{ color: '#7DD3FC' }}>
                    {hudSnapshot.repsCompleted} / {repTarget > 0 ? repTarget : t.openSetLabel}
                  </strong>
                </div>
                {latestFrame && (
                  <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: '#4ADE80' }}>
                    <span>{t.crcOk}</span>
                    <span>#{latestFrame.seq}</span>
                  </div>
                )}
              </div>
            )}

            {isModeB && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 12px',
                  borderRadius: '12px',
                  background: 'var(--accent-violet-soft)',
                  border: '1px solid var(--accent-violet-border)',
                  fontSize: '12px',
                  color: '#DDD6FE',
                  lineHeight: 1.45,
                }}
              >
                <ShieldCheckIcon size={16} />
                <span>{t.modeBNotice}</span>
              </div>
            )}
          </section>

          {/* Mode A Kinematics Card (Strictly Hidden in Mode B) */}
          {!isModeB && (
            <section className="bento-card span-5">
              <div className="card-kicker-row">
                <h2 className="card-kicker">{t.modeAKinematicsHeading}</h2>
                <span className="mono" style={{ fontSize: '11.5px', color: '#7DD3FC', fontWeight: 700 }}>
                  VL53L1X · k={effPulleyK}
                </span>
              </div>

              <div className="kinematics-split">
                <div className="stack-column-box">
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textAlign: 'center' }}>
                    {t.stackColumnLabel}
                  </span>
                  <div className="stack-track">
                    <div
                      className="stack-fill"
                      style={{ transform: `scaleY(${Math.max(0.04, Math.min(1, heightPct / 100)).toFixed(4)})` }}
                    />
                  </div>
                  <span className="display-num" style={{ fontSize: '20px', fontWeight: 800, color: '#7DD3FC' }}>
                    {heightMm} <span style={{ fontSize: '12px', fontWeight: 600 }}>mm</span>
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', justifyContent: 'center' }}>
                  <div className={`stat-tile ${brakeActive ? 'brake' : ''}`}>
                    <span className="stat-lbl">{t.vHandleLabel}</span>
                    <span className="stat-val" style={{ color: brakeActive ? '#FDBA74' : 'var(--text-primary)' }}>
                      {velHandleMs.toFixed(2)} <span style={{ fontSize: '13px', fontWeight: 600 }}>m/s</span>
                    </span>
                  </div>

                  <div className="stat-tile">
                    <span className="stat-lbl">{t.pRelLabel}</span>
                    <span className="display-num" style={{ fontSize: '22px', fontWeight: 800, color: '#7DD3FC' }}>
                      {pRelLeft} / {pRelRight}
                    </span>
                  </div>
                </div>
              </div>

              {brakeActive && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: '11px',
                    background: 'var(--accent-orange-soft)',
                    border: '1px solid var(--accent-orange-border)',
                    color: '#FED7AA',
                    fontSize: '12px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                  }}
                >
                  <AlertTriangleIcon size={15} />
                  <span>
                    {t.brakeActiveBanner} (v_stack {velStackMs.toFixed(2)} m/s)
                  </span>
                </div>
              )}

              <button
                type="button"
                className="accordion-toggle"
                aria-expanded={showAdvKinematics}
                onClick={() => setShowAdvKinematics((prev) => !prev)}
              >
                <span>{showAdvKinematics ? t.collapseAdvParams : t.expandAdvParams}</span>
                <span className={`accordion-chevron ${showAdvKinematics ? 'open' : ''}`}>
                  <ChevronDownIcon size={16} />
                </span>
              </button>

              {showAdvKinematics && (
                <div className="accordion-panel">
                  <div className="tabular" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                    <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{t.peakPrelLabel}</span>
                    <strong style={{ color: '#4ADE80' }}>{selectedSet.peakPrelIndex}</strong>
                  </div>
                  <div className="tabular" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                    <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{t.tLeadThresholdLabel}</span>
                    <strong style={{ color: 'var(--text-primary)' }}>{tLeadSec.toFixed(2)} s</strong>
                  </div>
                  <div className="tabular" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{t.brakeBreakdownLabel}</span>
                    <strong style={{ color: selectedSet.brakeCueCount > 0 ? '#FDBA74' : '#4ADE80' }}>
                      {selectedSet.brakeCueCount > 0
                        ? `${selectedSet.brakeCueCount} (${selectedSet.brakeCueReps
                            .map((r) => (language === 'zh-Hant' ? `第${r}下` : `${t.repShort} ${r}`))
                            .join(', ')})`
                        : t.noBrakeEvents}
                    </strong>
                  </div>
                </div>
              )}
            </section>
          )}

          <div className="span-12">{renderPrimaryCta()}</div>
        </div>
      )}
    </div>
  );
}
