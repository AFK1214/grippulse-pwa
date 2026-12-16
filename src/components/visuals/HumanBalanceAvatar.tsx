import { BIOMECHANICS } from '../../ble/gattCodec';
import { TRANSLATIONS } from '../../i18n/translations';
import type { WorkoutStore } from '../../store/useWorkoutStore';
import { ActivityIcon, CheckCircleIcon, ShieldCheckIcon, ZapIcon } from '../Icons';

interface HumanBalanceAvatarProps {
  store: WorkoutStore;
}

export function HumanBalanceAvatar({ store }: HumanBalanceAvatarProps) {
  const { language, connectionStatus, latestFrame, activeMode } = store;
  const t = TRANSLATIONS[language];

  const isModeB = activeMode === 'B';
  const isStreaming = connectionStatus === 'BLE_LIVE' || connectionStatus === 'SIMULATOR';

  const fL = latestFrame?.forceLeftN ?? 0;
  const fR = latestFrame?.forceRightN ?? 0;
  const totalF = fL + fR;
  const maxF = Math.max(fL, fR);
  const aboveDeadband = isStreaming && maxF >= BIOMECHANICS.FORCE_DEADBAND_N;
  const asiPct = aboveDeadband && latestFrame ? latestFrame.asiPct : 0;

  const leftSharePct = aboveDeadband && totalF > 0.1 ? Math.round((fL / totalF) * 100) : 50;
  const rightSharePct = 100 - leftSharePct;

  const isLeftBehind =
    aboveDeadband &&
    (Boolean(latestFrame?.hapticLeft) || asiPct > BIOMECHANICS.ASI_THRESHOLD_PCT);
  const isRightBehind =
    aboveDeadband &&
    (Boolean(latestFrame?.hapticRight) || asiPct < -BIOMECHANICS.ASI_THRESHOLD_PCT);
  const isBalanced = aboveDeadband && !isLeftBehind && !isRightBehind;

  const beamTiltDeg = aboveDeadband
    ? Math.max(-11, Math.min(11, (asiPct / 22) * 11))
    : 0;
  const bubbleOffsetX = aboveDeadband
    ? Math.max(-52, Math.min(52, (asiPct / 22) * 52))
    : 0;

  let headline = t.readyHeadline;
  let subline = isStreaming ? t.readySubStreaming : t.readySubIdle;
  let statusColor = '#94A3B8';

  if (isLeftBehind) {
    headline = t.avatarLeftLagTitle;
    subline = t.leftBehindSub;
    statusColor = '#F59E0B';
  } else if (isRightBehind) {
    headline = t.avatarRightLagTitle;
    subline = t.rightBehindSub;
    statusColor = '#F59E0B';
  } else if (isBalanced) {
    headline = t.avatarBalancedTitle;
    subline = t.avatarBalancedSub;
    statusColor = '#10B981';
  }

  const leftColor = isLeftBehind ? '#F59E0B' : isBalanced ? '#10B981' : '#38BDF8';
  const rightColor = isRightBehind ? '#F59E0B' : isBalanced ? '#10B981' : '#38BDF8';

  return (
    <section
      className="bento-card"
      style={{
        borderColor: isLeftBehind || isRightBehind
          ? 'var(--accent-orange-border)'
          : isBalanced
          ? 'var(--accent-green-border)'
          : 'var(--border-subtle)',
      }}
    >
      <div className="card-kicker-row">
        <span className="card-kicker">{t.bilateralBalance}</span>
        <span
          style={{
            fontSize: '11.5px',
            fontWeight: 700,
            color: statusColor,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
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

      {/* Inline Human Back/Upper-Body SVG Avatar + Dynamic Bar + Wrist Ripples */}
      <svg
        viewBox="0 0 340 164"
        style={{
          width: '100%',
          height: 'auto',
          display: 'block',
          background: '#020617',
          borderRadius: '16px',
          border: '1px solid rgba(148, 163, 184, 0.14)',
        }}
        role="img"
        aria-label={t.bilateralBalance}
      >
        {/* Tilting Bar + Athlete Silhouette */}
        <g
          transform={`rotate(${beamTiltDeg.toFixed(1)} 170 42)`}
          style={{ transition: 'transform 150ms ease-out' }}
        >
          {/* Exercise Bar */}
          <line x1="68" y1="36" x2="272" y2="36" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
          <rect x="64" y="29" width="10" height="14" rx="4" fill="#475569" />
          <rect x="266" y="29" width="10" height="14" rx="4" fill="#475569" />
        </g>

        {/* Athlete Head */}
        <circle cx="170" cy="62" r="13" fill="#1E293B" stroke="#CBD5E1" strokeWidth="2" />

        {/* Left & Right Lat / Back Muscles */}
        <path
          d="M170 78 L138 82 L148 134 L170 134 Z"
          fill={leftColor}
          fillOpacity={isBalanced || isLeftBehind ? 0.82 : 0.35}
          stroke={leftColor}
          strokeWidth="1.5"
        />
        <path
          d="M170 78 L202 82 L192 134 L170 134 Z"
          fill={rightColor}
          fillOpacity={isBalanced || isRightBehind ? 0.82 : 0.35}
          stroke={rightColor}
          strokeWidth="1.5"
        />

        {/* Left Arm & Glove */}
        <g className={isLeftBehind ? 'svg-glove-pulse' : undefined}>
          <path
            d="M138 84 L112 66 L98 38"
            stroke={leftColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="98" cy="38" r="8" fill={leftColor} stroke="#0F172A" strokeWidth="2" />
          {isLeftBehind && (
            <>
              <circle cx="98" cy="38" r="15" stroke="#F59E0B" strokeWidth="1.8" strokeDasharray="4 3" fill="none" />
              <circle cx="98" cy="38" r="22" stroke="#F43F5E" strokeWidth="1.4" strokeDasharray="3 4" fill="none" />
            </>
          )}
        </g>

        {/* Right Arm & Glove */}
        <g className={isRightBehind ? 'svg-glove-pulse' : undefined}>
          <path
            d="M202 84 L228 66 L242 38"
            stroke={rightColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="242" cy="38" r="8" fill={rightColor} stroke="#0F172A" strokeWidth="2" />
          {isRightBehind && (
            <>
              <circle cx="242" cy="38" r="15" stroke="#F59E0B" strokeWidth="1.8" strokeDasharray="4 3" fill="none" />
              <circle cx="242" cy="38" r="22" stroke="#F43F5E" strokeWidth="1.4" strokeDasharray="3 4" fill="none" />
            </>
          )}
        </g>

        {/* Left & Right Share Labels Inside SVG */}
        <text x="22" y="106" fontSize="12" fontWeight="800" fill="#38BDF8" className="tabular">
          {language === 'zh-Hant' ? `左 ${leftSharePct}%` : `L ${leftSharePct}%`}
        </text>
        <text x="318" y="106" textAnchor="end" fontSize="12" fontWeight="800" fill="#FB923C" className="tabular">
          {language === 'zh-Hant' ? `右 ${rightSharePct}%` : `R ${rightSharePct}%`}
        </text>

        {/* Horizontal Level Bubble Track */}
        <rect
          x="74"
          y="140"
          width="192"
          height="14"
          rx="7"
          fill="#0F172A"
          stroke="rgba(148, 163, 184, 0.25)"
        />
        {/* Emerald Center Sweet-Spot Window */}
        <rect
          x="146"
          y="140"
          width="48"
          height="14"
          rx="7"
          fill="rgba(16, 185, 129, 0.2)"
          stroke="#10B981"
          strokeWidth="1.2"
        />
        <line x1="170" y1="138" x2="170" y2="156" stroke="rgba(248, 250, 252, 0.45)" strokeWidth="1.2" />
        {/* Moving Level Bubble */}
        <circle
          cx={170 + bubbleOffsetX}
          cy="147"
          r="5.5"
          fill={isLeftBehind || isRightBehind ? '#F59E0B' : isBalanced ? '#10B981' : '#94A3B8'}
          style={{ transition: 'cx 150ms ease-out' }}
        />
      </svg>

      <div className="coaching-pill">
        <div className="coaching-headline-row" style={{ color: statusColor }}>
          {isLeftBehind || isRightBehind ? (
            <ZapIcon size={18} />
          ) : isBalanced ? (
            <CheckCircleIcon size={18} />
          ) : (
            <ActivityIcon size={17} />
          )}
          <div className="coaching-headline">{headline}</div>
        </div>
        <div className="coaching-sub">{subline}</div>
      </div>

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
          <ShieldCheckIcon size={15} />
          <span>{t.modeBNotice}</span>
        </div>
      )}
    </section>
  );
}
