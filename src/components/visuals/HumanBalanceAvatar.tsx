import { BIOMECHANICS } from '../../ble/gattCodec';
import { toVectorExerciseId, type ExerciseId } from '../../data/exercisePresets';
import { TRANSLATIONS } from '../../i18n/translations';
import type { WorkoutStore } from '../../store/useWorkoutStore';
import {
  ActivityIcon,
  BluetoothIcon,
  CheckCircleIcon,
  ExternalLinkIcon,
  ShieldCheckIcon,
  ZapIcon,
} from '../Icons';

interface HumanBalanceAvatarProps {
  store: WorkoutStore;
}

function rotatePoint(x: number, y: number, cx: number, cy: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = x - cx;
  const dy = y - cy;
  return {
    x: cx + dx * cos - dy * sin,
    y: cy + dx * sin + dy * cos,
  };
}

function HandNode({
  cx,
  cy,
  color,
  isLagging,
  side,
}: {
  cx: number;
  cy: number;
  color: string;
  isLagging: boolean;
  side?: 'left' | 'right';
}) {
  return (
    <g className={isLagging ? 'svg-glove-pulse' : undefined} data-hand-node={side}>
      <circle cx={cx} cy={cy} r="10.5" fill={color} fillOpacity="0.22" />
      <circle
        cx={cx}
        cy={cy}
        r="6"
        fill={color}
        stroke="#020617"
        strokeWidth="1.8"
      />
      {isLagging && (
        <>
          <circle
            cx={cx}
            cy={cy}
            r="14"
            stroke="#f87171"
            strokeWidth="1.6"
            strokeDasharray="3 3"
            fill="none"
          />
          <circle
            cx={cx}
            cy={cy}
            r="19"
            stroke="#f87171"
            strokeWidth="1.2"
            strokeDasharray="2 4"
            fill="none"
            strokeOpacity="0.7"
          />
        </>
      )}
    </g>
  );
}

function SplitTorso({
  topY,
  botY,
  halfShoulderW,
  halfWaistW,
  leftColor,
  rightColor,
  highlightActive,
}: {
  topY: number;
  botY: number;
  halfShoulderW: number;
  halfWaistW: number;
  leftColor: string;
  rightColor: string;
  highlightActive: boolean;
}) {
  const fillOpacity = highlightActive ? 0.42 : 0.22;
  return (
    <g>
      <path
        d={`M 130 ${topY} L ${130 - halfShoulderW} ${topY + 4} L ${130 - halfWaistW} ${botY} L 130 ${botY} Z`}
        fill={leftColor}
        fillOpacity={fillOpacity}
        stroke={leftColor}
        strokeWidth="1.4"
      />
      <path
        d={`M 130 ${topY} L ${130 + halfShoulderW} ${topY + 4} L ${130 + halfWaistW} ${botY} L 130 ${botY} Z`}
        fill={rightColor}
        fillOpacity={fillOpacity}
        stroke={rightColor}
        strokeWidth="1.4"
      />
    </g>
  );
}

export function HumanBalanceAvatar({ store }: HumanBalanceAvatarProps) {
  const {
    language,
    bleSupport,
    connectionStatus,
    latestFrame,
    activeMode,
    selectedPreset,
    primaryZone,
    actions,
  } = store;
  const t = TRANSLATIONS[language];

  const isModeB = activeMode === 'B';
  const isConnecting = connectionStatus === 'CONNECTING';
  const isDisconnectedStandby = connectionStatus === 'DISCONNECTED' || isConnecting;
  const isStreaming = connectionStatus === 'BLE_LIVE' || connectionStatus === 'SIMULATOR';
  const currentHref = typeof window !== 'undefined' ? window.location.href : '';
  const bluefyUrl = currentHref
    ? `bluefy://open?url=${encodeURIComponent(currentHref)}`
    : 'bluefy://';
  const exerciseId = toVectorExerciseId(selectedPreset.id);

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
    ? Math.max(-8, Math.min(8, (asiPct / 22) * 8))
    : 0;
  const bias = aboveDeadband ? Math.max(-1, Math.min(1, asiPct / 22)) : 0;
  const effortRatio = aboveDeadband ? Math.max(0, Math.min(1, totalF / 260)) : 0;
  const bubbleOffsetX = aboveDeadband
    ? Math.max(-46, Math.min(46, (asiPct / 22) * 46))
    : 0;

  let headline = t.readyHeadline;
  let subline = isStreaming ? t.readySubStreaming : t.readySubIdle;
  let statusColor = '#94A3B8';

  if (isLeftBehind) {
    headline = t.avatarLeftLagTitle;
    subline = t.leftBehindSub;
    statusColor = '#f87171';
  } else if (isRightBehind) {
    headline = t.avatarRightLagTitle;
    subline = t.rightBehindSub;
    statusColor = '#f87171';
  } else if (isBalanced) {
    headline = primaryZone === 'B' ? t.avatarBalancedPushTitle : t.avatarBalancedTitle;
    subline = t.avatarBalancedSub;
    statusColor = '#10b981';
  }

  const leftColor = isLeftBehind ? '#f87171' : isBalanced ? '#10b981' : '#38bdf8';
  const rightColor = isRightBehind ? '#f87171' : isBalanced ? '#10b981' : '#f97316';
  const highlightActive = isBalanced || isLeftBehind || isRightBehind;

  const renderPose = (id: ExerciseId) => {
    switch (id) {
      case 'lat_pulldown':
        return (
          <g>
            {/* Top Pulley & Cable */}
            <circle cx="130" cy="10" r="4.5" fill="#0f172a" stroke="#64748b" strokeWidth="1.8" />
            <line x1="130" y1="14.5" x2="130" y2="23" stroke="#64748b" strokeWidth="1.8" strokeDasharray="3 2" />
            {/* Head & Seated Torso */}
            <circle cx="130" cy="42" r="9.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.8" />
            <SplitTorso topY={54} botY={102} halfShoulderW={21} halfWaistW={14} leftColor={leftColor} rightColor={rightColor} highlightActive={highlightActive} />
            {/* Y-Arms gripping Overhead Curved Lat Bar */}
            <path d="M 110 58 L 93 43 L 82 26" stroke={leftColor} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 150 58 L 167 43 L 178 26" stroke={rightColor} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <g transform={`rotate(${beamTiltDeg.toFixed(1)} 130 23)`} style={{ transition: 'transform 150ms ease-out' }}>
              <path d="M 68 30 L 84 23 L 176 23 L 192 30" stroke="#94a3b8" strokeWidth="4.2" strokeLinecap="round" fill="none" />
              <HandNode cx={82} cy={25} color={leftColor} isLagging={isLeftBehind} />
              <HandNode cx={178} cy={25} color={rightColor} isLagging={isRightBehind} />
            </g>
          </g>
        );

      case 'seated_row':
        return (
          <g>
            {/* Front Pulley + Horizontal Cable */}
            <circle cx="130" cy="108" r="4.5" fill="#0f172a" stroke="#64748b" strokeWidth="1.8" />
            <line x1="130" y1="77" x2="130" y2="103.5" stroke="#64748b" strokeWidth="2" strokeDasharray="3 2" />
            {/* Head & Seated Torso */}
            <circle cx="130" cy="30" r="9.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.8" />
            <SplitTorso topY={42} botY={92} halfShoulderW={21} halfWaistW={15} leftColor={leftColor} rightColor={rightColor} highlightActive={highlightActive} />
            {/* Elbows Pulled Back Tight Beside Waist -> Hands on Central V-Handle */}
            <path d="M 110 47 L 93 64 L 114 75" stroke={leftColor} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 150 47 L 167 64 L 146 75" stroke={rightColor} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <g transform={`rotate(${beamTiltDeg.toFixed(1)} 130 75)`} style={{ transition: 'transform 150ms ease-out' }}>
              <path d="M 114 75 L 130 82 L 146 75" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <HandNode cx={114} cy={75} color={leftColor} isLagging={isLeftBehind} />
              <HandNode cx={146} cy={75} color={rightColor} isLagging={isRightBehind} />
            </g>
          </g>
        );

      case 'straight_arm_pulldown':
        return (
          <g>
            {/* Overhead Angled Cable */}
            <circle cx="130" cy="9" r="4.5" fill="#0f172a" stroke="#64748b" strokeWidth="1.8" />
            <line x1="130" y1="13.5" x2="112" y2="90" stroke="#64748b" strokeWidth="1.4" strokeDasharray="3 2" />
            <line x1="130" y1="13.5" x2="148" y2="90" stroke="#64748b" strokeWidth="1.4" strokeDasharray="3 2" />
            {/* Head & Standing Torso */}
            <circle cx="130" cy="30" r="9.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.8" />
            <SplitTorso topY={42} botY={88} halfShoulderW={21} halfWaistW={14} leftColor={leftColor} rightColor={rightColor} highlightActive={highlightActive} />
            {/* Arms Extended Straight Downward to Thigh-Level Straight Bar */}
            <path d="M 109 46 L 102 69 L 98 92" stroke={leftColor} strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M 151 46 L 158 69 L 162 92" stroke={rightColor} strokeWidth="6" strokeLinecap="round" fill="none" />
            <g transform={`rotate(${beamTiltDeg.toFixed(1)} 130 92)`} style={{ transition: 'transform 150ms ease-out' }}>
              <line x1="88" y1="92" x2="172" y2="92" stroke="#94a3b8" strokeWidth="4.2" strokeLinecap="round" />
              <HandNode cx={98} cy={92} color={leftColor} isLagging={isLeftBehind} />
              <HandNode cx={162} cy={92} color={rightColor} isLagging={isRightBehind} />
            </g>
          </g>
        );

      case 'tricep_pushdown':
        return (
          <g>
            {/* Top Pulley + Split V-Rope */}
            <circle cx="130" cy="10" r="4.5" fill="#0f172a" stroke="#64748b" strokeWidth="1.8" />
            <line x1="130" y1="14.5" x2="130" y2="34" stroke="#64748b" strokeWidth="1.8" />
            {/* Head & Standing Torso */}
            <circle cx="130" cy="36" r="9.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.8" />
            <SplitTorso topY={48} botY={96} halfShoulderW={20} halfWaistW={14} leftColor={leftColor} rightColor={rightColor} highlightActive={highlightActive} />
            {/* Upper Arms Tucked Vertically Beside Ribs -> Pressing V-Rope Ends Down */}
            <path d="M 111 52 L 105 68 L 102 86" stroke={leftColor} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 149 52 L 155 68 L 158 86" stroke={rightColor} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <g transform={`rotate(${beamTiltDeg.toFixed(1)} 130 62)`} style={{ transition: 'transform 150ms ease-out' }}>
              <path d="M 130 34 L 102 86" stroke="#94a3b8" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M 130 34 L 158 86" stroke="#94a3b8" strokeWidth="2.8" strokeLinecap="round" />
              <HandNode cx={102} cy={86} color={leftColor} isLagging={isLeftBehind} />
              <HandNode cx={158} cy={86} color={rightColor} isLagging={isRightBehind} />
            </g>
          </g>
        );

      case 'chest_press_machine':
        return (
          <g>
            {/* Machine Backrest Pad */}
            <rect x="115" y="42" width="30" height="58" rx="7" fill="#0f172a" stroke="#475569" strokeWidth="1.8" />
            {/* Head & Seated Torso */}
            <circle cx="130" cy="30" r="9.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.8" />
            <SplitTorso topY={44} botY={94} halfShoulderW={21} halfWaistW={14} leftColor={leftColor} rightColor={rightColor} highlightActive={highlightActive} />
            {/* Wide Elbows Pressing Dual Vertical Machine Handles */}
            <path d="M 110 49 L 86 58 L 76 62" stroke={leftColor} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 150 49 L 174 58 L 184 62" stroke={rightColor} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <g transform={`rotate(${beamTiltDeg.toFixed(1)} 130 62)`} style={{ transition: 'transform 150ms ease-out' }}>
              <line x1="76" y1="48" x2="76" y2="76" stroke="#94a3b8" strokeWidth="4.5" strokeLinecap="round" />
              <line x1="184" y1="48" x2="184" y2="76" stroke="#94a3b8" strokeWidth="4.5" strokeLinecap="round" />
              <HandNode cx={76} cy={62} color={leftColor} isLagging={isLeftBehind} />
              <HandNode cx={184} cy={62} color={rightColor} isLagging={isRightBehind} />
            </g>
          </g>
        );

      case 'shoulder_press_machine':
        return (
          <g>
            {/* Seat Backrest */}
            <rect x="118" y="48" width="24" height="52" rx="6" fill="#0f172a" stroke="#475569" strokeWidth="1.6" />
            {/* Head & Seated Torso */}
            <circle cx="130" cy="36" r="9.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.8" />
            <SplitTorso topY={48} botY={98} halfShoulderW={21} halfWaistW={14} leftColor={leftColor} rightColor={rightColor} highlightActive={highlightActive} />
            {/* W-Pose Elbows at Shoulder Height Pushing Dual Overhead Handles */}
            <path d="M 110 53 L 88 58 L 84 32" stroke={leftColor} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 150 53 L 172 58 L 176 32" stroke={rightColor} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <g transform={`rotate(${beamTiltDeg.toFixed(1)} 130 32)`} style={{ transition: 'transform 150ms ease-out' }}>
              <line x1="70" y1="32" x2="96" y2="32" stroke="#94a3b8" strokeWidth="4.2" strokeLinecap="round" />
              <line x1="164" y1="32" x2="190" y2="32" stroke="#94a3b8" strokeWidth="4.2" strokeLinecap="round" />
              <HandNode cx={84} cy={32} color={leftColor} isLagging={isLeftBehind} />
              <HandNode cx={176} cy={32} color={rightColor} isLagging={isRightBehind} />
            </g>
          </g>
        );

      case 'cable_curl_face_pull':
        return (
          <g>
            {/* Dual Cable Towers on Left & Right Edges */}
            <line x1="54" y1="16" x2="54" y2="104" stroke="#475569" strokeWidth="2.8" strokeLinecap="round" />
            <line x1="206" y1="16" x2="206" y2="104" stroke="#475569" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="54" cy="40" r="3.5" fill="#64748b" />
            <circle cx="206" cy="40" r="3.5" fill="#64748b" />
            {/* Side Cables Angled Inward to Stirrup Handles */}
            <line x1="54" y1="40" x2="90" y2="54" stroke="#64748b" strokeWidth="1.8" strokeDasharray="3 2" />
            <line x1="206" y1="40" x2="170" y2="54" stroke="#64748b" strokeWidth="1.8" strokeDasharray="3 2" />
            {/* Head & Standing Torso */}
            <circle cx="130" cy="34" r="9.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.8" />
            <SplitTorso topY={46} botY={98} halfShoulderW={21} halfWaistW={14} leftColor={leftColor} rightColor={rightColor} highlightActive={highlightActive} />
            {/* Bent Arms Holding Stirrup Handles Near Shoulders */}
            <path d="M 110 50 L 98 68 L 90 54" stroke={leftColor} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 150 50 L 162 68 L 170 54" stroke={rightColor} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <HandNode cx={90} cy={54} color={leftColor} isLagging={isLeftBehind} />
            <HandNode cx={170} cy={54} color={rightColor} isLagging={isRightBehind} />
          </g>
        );

      case 'smith_bench_press': {
        const bodyShiftX = bias * 5;
        const bodyTiltDeg = -bias * 6;
        const handShiftX = bias * 3;
        const barY = 64;
        const leftHandX = 86 + handShiftX;
        const rightHandX = 174 + handShiftX;
        const lShBase = rotatePoint(111, 49, 130, 66, bodyTiltDeg);
        const rShBase = rotatePoint(149, 49, 130, 66, bodyTiltDeg);
        const lSh = { x: lShBase.x + bodyShiftX, y: lShBase.y };
        const rSh = { x: rShBase.x + bodyShiftX, y: rShBase.y };
        const lElb = { x: (lSh.x + leftHandX) / 2 - 4, y: (lSh.y + barY) / 2 - 1 + bias * 3 };
        const rElb = { x: (rSh.x + rightHandX) / 2 + 4, y: (rSh.y + barY) / 2 - 1 - bias * 3 };

        return (
          <g>
            {/* Fixed Vertical Smith Guide Rails + Bench Silhouette */}
            <line x1="56" y1="12" x2="56" y2="108" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
            <line x1="204" y1="12" x2="204" y2="108" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
            <rect x="114" y="42" width="32" height="62" rx="6" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
            {/* Moving Athlete Body on Bench */}
            <g
              data-avatar-body="smith_bench_press"
              transform={`translate(${bodyShiftX.toFixed(1)}, 0) rotate(${bodyTiltDeg.toFixed(1)} 130 66)`}
              style={{ transition: 'transform 150ms ease-out' }}
            >
              <circle cx="130" cy="30" r="9.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.8" />
              <SplitTorso topY={44} botY={96} halfShoulderW={20} halfWaistW={14} leftColor={leftColor} rightColor={rightColor} highlightActive={highlightActive} />
            </g>
            {/* Articulated Pressing Arms Connected to Tilted Shoulders */}
            <path
              d={`M ${lSh.x.toFixed(1)} ${lSh.y.toFixed(1)} L ${lElb.x.toFixed(1)} ${lElb.y.toFixed(1)} L ${leftHandX.toFixed(1)} ${barY}`}
              stroke={leftColor}
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d={`M ${rSh.x.toFixed(1)} ${rSh.y.toFixed(1)} L ${rElb.x.toFixed(1)} ${rElb.y.toFixed(1)} L ${rightHandX.toFixed(1)} ${barY}`}
              stroke={rightColor}
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            {/* Strictly Horizontal Rail-Guided Barbell (0° rotation) */}
            <g data-fixed-equipment="smith_bench_press">
              <rect x="51" y="57" width="10" height="14" rx="2" fill="#64748b" />
              <rect x="199" y="57" width="10" height="14" rx="2" fill="#64748b" />
              <line data-fixed-bar="smith_bench_press" x1="56" y1="64" x2="204" y2="64" stroke="#94a3b8" strokeWidth="4.2" strokeLinecap="round" />
            </g>
            <HandNode cx={leftHandX} cy={barY} color={leftColor} isLagging={isLeftBehind} side="left" />
            <HandNode cx={rightHandX} cy={barY} color={rightColor} isLagging={isRightBehind} side="right" />
          </g>
        );
      }

      case 'smith_overhead_press': {
        const barY = 35 - effortRatio * 7;
        const bodyShiftX = bias * 5.5;
        const bodyTiltDeg = -bias * 6.5;
        const handShiftX = bias * 3;
        const leftHandX = 88 + handShiftX;
        const rightHandX = 172 + handShiftX;
        const lShBase = rotatePoint(110, 66, 130, 80, bodyTiltDeg);
        const rShBase = rotatePoint(150, 66, 130, 80, bodyTiltDeg);
        const lSh = { x: lShBase.x + bodyShiftX, y: lShBase.y };
        const rSh = { x: rShBase.x + bodyShiftX, y: rShBase.y };
        const lElb = { x: (lSh.x + leftHandX) / 2 - 7, y: (lSh.y + barY) / 2 + 4 + bias * 2.5 };
        const rElb = { x: (rSh.x + rightHandX) / 2 + 7, y: (rSh.y + barY) / 2 + 4 - bias * 2.5 };

        return (
          <g>
            {/* Fixed Vertical Smith Guide Rails */}
            <line x1="56" y1="12" x2="56" y2="108" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
            <line x1="204" y1="12" x2="204" y2="108" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
            {/* Moving Athlete Body */}
            <g
              data-avatar-body="smith_overhead_press"
              transform={`translate(${bodyShiftX.toFixed(1)}, 0) rotate(${bodyTiltDeg.toFixed(1)} 130 80)`}
              style={{ transition: 'transform 150ms ease-out' }}
            >
              <circle cx="130" cy="50" r="9.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.8" />
              <SplitTorso topY={62} botY={106} halfShoulderW={21} halfWaistW={14} leftColor={leftColor} rightColor={rightColor} highlightActive={highlightActive} />
            </g>
            {/* Articulated Arms Pressing Barbell Vertically */}
            <path
              d={`M ${lSh.x.toFixed(1)} ${lSh.y.toFixed(1)} L ${lElb.x.toFixed(1)} ${lElb.y.toFixed(1)} L ${leftHandX.toFixed(1)} ${barY.toFixed(1)}`}
              stroke={leftColor}
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d={`M ${rSh.x.toFixed(1)} ${rSh.y.toFixed(1)} L ${rElb.x.toFixed(1)} ${rElb.y.toFixed(1)} L ${rightHandX.toFixed(1)} ${barY.toFixed(1)}`}
              stroke={rightColor}
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            {/* Strictly Horizontal Rail-Guided Barbell (vertical rail slide only, 0° rotation) */}
            <g data-fixed-equipment="smith_overhead_press">
              <rect x="51" y={Number((barY - 7).toFixed(1))} width="10" height="14" rx="2" fill="#64748b" />
              <rect x="199" y={Number((barY - 7).toFixed(1))} width="10" height="14" rx="2" fill="#64748b" />
              <line
                data-fixed-bar="smith_overhead_press"
                x1="56"
                y1={Number(barY.toFixed(1))}
                x2="204"
                y2={Number(barY.toFixed(1))}
                stroke="#94a3b8"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
            </g>
            <HandNode cx={leftHandX} cy={barY} color={leftColor} isLagging={isLeftBehind} side="left" />
            <HandNode cx={rightHandX} cy={barY} color={rightColor} isLagging={isRightBehind} side="right" />
          </g>
        );
      }

      case 'barbell_bench_press':
        return (
          <g>
            {/* Flat Bench Support */}
            <rect x="114" y="42" width="32" height="62" rx="6" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
            {/* Head & Supine Torso */}
            <circle cx="130" cy="30" r="9.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.8" />
            <SplitTorso topY={44} botY={96} halfShoulderW={21} halfWaistW={14} leftColor={leftColor} rightColor={rightColor} highlightActive={highlightActive} />
            {/* Arms Angled Out Gripping Horizontal Free Barbell */}
            <path d="M 110 49 L 94 56 L 86 64" stroke={leftColor} strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M 150 49 L 166 56 L 174 64" stroke={rightColor} strokeWidth="6" strokeLinecap="round" fill="none" />
            <g transform={`rotate(${beamTiltDeg.toFixed(1)} 130 64)`} style={{ transition: 'transform 150ms ease-out' }}>
              <rect x="52" y="49" width="7" height="30" rx="2" fill="#64748b" />
              <rect x="61" y="53" width="5" height="22" rx="1.5" fill="#475569" />
              <rect x="194" y="53" width="5" height="22" rx="1.5" fill="#475569" />
              <rect x="201" y="49" width="7" height="30" rx="2" fill="#64748b" />
              <line x1="59" y1="64" x2="201" y2="64" stroke="#94a3b8" strokeWidth="4.2" strokeLinecap="round" />
              <HandNode cx={86} cy={64} color={leftColor} isLagging={isLeftBehind} />
              <HandNode cx={174} cy={64} color={rightColor} isLagging={isRightBehind} />
            </g>
          </g>
        );

      case 'barbell_smith_row':
        return (
          <g>
            {/* Forward-Hinged Athlete Silhouette */}
            <circle cx="130" cy="26" r="9.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.8" />
            <SplitTorso topY={38} botY={78} halfShoulderW={22} halfWaistW={15} leftColor={leftColor} rightColor={rightColor} highlightActive={highlightActive} />
            {/* Bent-Over Legs Stance */}
            <path d="M 120 78 L 114 106 M 140 78 L 146 106" stroke="#475569" strokeWidth="5.5" strokeLinecap="round" />
            {/* Arms Pulling Horizontal Barbell Up Toward Lower Ribs */}
            <path d="M 110 44 L 96 58 L 90 78" stroke={leftColor} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 150 44 L 164 58 L 170 78" stroke={rightColor} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <g transform={`rotate(${beamTiltDeg.toFixed(1)} 130 78)`} style={{ transition: 'transform 150ms ease-out' }}>
              <rect x="54" y="64" width="7" height="28" rx="2" fill="#64748b" />
              <rect x="199" y="64" width="7" height="28" rx="2" fill="#64748b" />
              <line x1="61" y1="78" x2="199" y2="78" stroke="#94a3b8" strokeWidth="4.2" strokeLinecap="round" />
              <HandNode cx={90} cy={78} color={leftColor} isLagging={isLeftBehind} />
              <HandNode cx={170} cy={78} color={rightColor} isLagging={isRightBehind} />
            </g>
          </g>
        );

      case 'pull_ups': {
        const barY = 20;
        const bodyShiftX = bias * 6;
        const bodyLiftY = -effortRatio * 8;
        const bodyTiltDeg = -bias * 7;
        const handShiftX = bias * 3;
        const leftHandX = 82 + handShiftX;
        const rightHandX = 178 + handShiftX;
        const lShBase = rotatePoint(110, 60, 130, 68, bodyTiltDeg);
        const rShBase = rotatePoint(150, 60, 130, 68, bodyTiltDeg);
        const lSh = { x: lShBase.x + bodyShiftX, y: lShBase.y + bodyLiftY };
        const rSh = { x: rShBase.x + bodyShiftX, y: rShBase.y + bodyLiftY };
        const lElb = {
          x: (lSh.x + leftHandX) / 2 - 7 - effortRatio * 3,
          y: (lSh.y + barY) / 2 + 3 + bias * 2.5,
        };
        const rElb = {
          x: (rSh.x + rightHandX) / 2 + 7 + effortRatio * 3,
          y: (rSh.y + barY) / 2 + 3 - bias * 2.5,
        };

        return (
          <g>
            {/* Stationary Pull-Up Frame & Fixed Horizontal Iron Bar */}
            <g data-fixed-equipment="pull_ups">
              <line x1="62" y1="16" x2="62" y2="108" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
              <line x1="198" y1="16" x2="198" y2="108" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
              <line data-fixed-bar="pull_ups" x1="60" y1="20" x2="200" y2="20" stroke="#94a3b8" strokeWidth="4.8" strokeLinecap="round" />
            </g>
            {/* Moving Athlete Body Lifting & Tilting Toward Stronger Arm */}
            <g
              data-avatar-body="pull_ups"
              transform={`translate(${bodyShiftX.toFixed(1)}, ${bodyLiftY.toFixed(1)}) rotate(${bodyTiltDeg.toFixed(1)} 130 68)`}
              style={{ transition: 'transform 150ms ease-out' }}
            >
              <circle cx="130" cy="44" r="9.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.8" />
              <SplitTorso topY={56} botY={102} halfShoulderW={21} halfWaistW={14} leftColor={leftColor} rightColor={rightColor} highlightActive={highlightActive} />
            </g>
            {/* Articulated Arms Pulling Body Up to Fixed Bar */}
            <path
              d={`M ${lSh.x.toFixed(1)} ${lSh.y.toFixed(1)} L ${lElb.x.toFixed(1)} ${lElb.y.toFixed(1)} L ${leftHandX.toFixed(1)} ${barY}`}
              stroke={leftColor}
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d={`M ${rSh.x.toFixed(1)} ${rSh.y.toFixed(1)} L ${rElb.x.toFixed(1)} ${rElb.y.toFixed(1)} L ${rightHandX.toFixed(1)} ${barY}`}
              stroke={rightColor}
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <HandNode cx={leftHandX} cy={barY} color={leftColor} isLagging={isLeftBehind} side="left" />
            <HandNode cx={rightHandX} cy={barY} color={rightColor} isLagging={isRightBehind} side="right" />
          </g>
        );
      }

      case 'barbell_deadlift':
      default:
        return (
          <g>
            {/* Head, Upright Torso & Lower-Body Stance */}
            <circle cx="130" cy="22" r="9.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.8" />
            <SplitTorso topY={34} botY={74} halfShoulderW={20} halfWaistW={14} leftColor={leftColor} rightColor={rightColor} highlightActive={highlightActive} />
            <path d="M 121 74 L 118 106 M 139 74 L 142 106" stroke="#475569" strokeWidth="5.5" strokeLinecap="round" />
            {/* Straight Hanging Arms to Low Barbell */}
            <path d="M 110 38 L 103 62 L 96 86" stroke={leftColor} strokeWidth="5.8" strokeLinecap="round" fill="none" />
            <path d="M 150 38 L 157 62 L 164 86" stroke={rightColor} strokeWidth="5.8" strokeLinecap="round" fill="none" />
            <g transform={`rotate(${beamTiltDeg.toFixed(1)} 130 86)`} style={{ transition: 'transform 150ms ease-out' }}>
              <rect x="56" y="66" width="9" height="40" rx="2.5" fill="#64748b" />
              <rect x="195" y="66" width="9" height="40" rx="2.5" fill="#64748b" />
              <line x1="65" y1="86" x2="195" y2="86" stroke="#94a3b8" strokeWidth="4.2" strokeLinecap="round" />
              <HandNode cx={96} cy={86} color={leftColor} isLagging={isLeftBehind} />
              <HandNode cx={164} cy={86} color={rightColor} isLagging={isRightBehind} />
            </g>
          </g>
        );
    }
  };

  return (
    <section
      className="bento-card"
      style={{
        borderColor: isLeftBehind || isRightBehind
          ? 'var(--accent-rose-border)'
          : isBalanced
          ? 'var(--accent-green-border)'
          : 'var(--border-subtle)',
      }}
    >
      <div className="card-kicker-row">
        <h2 className="card-kicker">{t.bilateralBalance}</h2>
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

      {/* Dynamic Front/3-Quarter Exercise Pose + Equipment + Level Bubble SVG */}
      <svg
        viewBox="0 0 260 145"
        data-avatar-pose={exerciseId}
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
        {renderPose(exerciseId)}

        {/* Left & Right Share Labels Flanking Figure */}
        <text x="12" y="74" fontSize="11.5" fontWeight="800" fill="#38bdf8" className="tabular">
          {language === 'zh-Hant' ? `左 ${leftSharePct}%` : `L ${leftSharePct}%`}
        </text>
        <text x="248" y="74" textAnchor="end" fontSize="11.5" fontWeight="800" fill="#f97316" className="tabular">
          {language === 'zh-Hant' ? `右 ${rightSharePct}%` : `R ${rightSharePct}%`}
        </text>

        {/* Horizontal Level Bubble Track */}
        <rect
          x="56"
          y="124"
          width="148"
          height="12"
          rx="6"
          fill="#0F172A"
          stroke="rgba(148, 163, 184, 0.25)"
        />
        {/* Emerald Center Sweet-Spot Window */}
        <rect
          x="108"
          y="124"
          width="44"
          height="12"
          rx="6"
          fill="rgba(16, 185, 129, 0.2)"
          stroke="#10b981"
          strokeWidth="1.2"
        />
        <line x1="130" y1="122" x2="130" y2="138" stroke="rgba(248, 250, 252, 0.45)" strokeWidth="1.2" />
        {/* Moving Level Bubble */}
        <circle
          cx={130 + bubbleOffsetX}
          cy="130"
          r="5"
          fill={isLeftBehind || isRightBehind ? '#f87171' : isBalanced ? '#10b981' : '#94A3B8'}
          style={{ transition: 'cx 150ms ease-out' }}
        />
      </svg>

      {isDisconnectedStandby ? (
        <div className="standby-instrument-card" role="status" aria-live="polite" aria-atomic="true">
          <div className="standby-card-head">
            <span className="standby-beacon-slot">
              <span
                className={`standby-beacon lg ${isConnecting ? 'is-scanning' : ''}`}
                aria-hidden="true"
              >
                <span className="standby-beacon-ring" />
                <span className="standby-beacon-core" />
              </span>
            </span>
            <div className="standby-card-copy">
              <div className="standby-card-title">
                {isConnecting
                  ? t.scanningGripPulse
                  : language === 'zh-Hant'
                  ? '等待 GripPulse 藍牙訊號'
                  : 'Awaiting GripPulse Telemetry'}
              </div>
              <div className="standby-card-sub">
                {language === 'zh-Hant'
                  ? isModeB
                    ? '模式 B · 請開啟雙手套電源並配對主機，或先啟用 20 Hz 模擬訓練。'
                    : '模式 A · 請開啟雙手套並插妥雷射插銷，再配對 ESP32-C3 主機。'
                  : isModeB
                  ? 'Mode B · Power on L/R gloves to pair, or launch the 20 Hz Demo below.'
                  : 'Mode A · Power on L/R gloves and seat laser pin, then pair ESP32-C3.'}
              </div>
            </div>
          </div>

          <div className="standby-card-actions">
            {bleSupport.isSupported ? (
              <button
                type="button"
                className="btn btn-connect btn-sm standby-pair-btn"
                disabled={isConnecting}
                onClick={() => void actions.connectBle()}
              >
                <BluetoothIcon size={15} />
                <span>{isConnecting ? t.scanningGripPulse : t.connectBleBtn}</span>
              </button>
            ) : bleSupport.isIos ? (
              <a
                href={bluefyUrl}
                className="btn btn-connect btn-sm standby-pair-btn btn-link-reset"
              >
                <ExternalLinkIcon size={15} />
                <span>{t.openInBluefyConnect}</span>
              </a>
            ) : (
              <button
                type="button"
                className="btn btn-connect btn-sm standby-pair-btn"
                onClick={() => store.setDrawerOpen(true)}
              >
                <BluetoothIcon size={15} />
                <span>{t.connectBleBtn}</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-surface btn-sm"
              onClick={actions.startDemoWorkout}
            >
              <span>{t.tryDemoWorkout}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="coaching-pill" role="status" aria-live="polite" aria-atomic="true">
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
          <ShieldCheckIcon size={15} />
          <span>{t.modeBNotice}</span>
        </div>
      )}
    </section>
  );
}
