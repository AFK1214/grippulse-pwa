import type React from 'react';
import type { ExerciseId } from '../data/exercisePresets';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/telemetry';

interface ExerciseVectorGraphicProps {
  exerciseId: ExerciseId;
  exerciseName: string;
  mode: 'A' | 'B';
  primaryZone: 'A' | 'B';
  forceLeftN: number;
  forceRightN: number;
  asiPct: number;
  language?: Language;
}

export const ExerciseVectorGraphic: React.FC<ExerciseVectorGraphicProps> = ({
  exerciseId,
  exerciseName,
  mode,
  primaryZone,
  forceLeftN,
  forceRightN,
  asiPct,
  language = 'zh-Hant',
}) => {
  const t = TRANSLATIONS[language];
  const leftWeak = asiPct > 15;
  const rightWeak = asiPct < -15;
  const isActive = forceLeftN > 5 || forceRightN > 5;

  const leftColor = leftWeak ? '#f87171' : '#38bdf8';
  const rightColor = rightWeak ? '#f87171' : '#f97316';
  const leftOpacity = isActive ? Math.min(1, 0.45 + forceLeftN / 220) : 0.75;
  const rightOpacity = isActive ? Math.min(1, 0.45 + forceRightN / 220) : 0.75;

  const renderVectorPaths = () => {
    switch (exerciseId) {
      case 'lat_pulldown':
        return (
          <>
            {/* Top Pulley & Cable */}
            <circle cx="120" cy="14" r="5" stroke="#64748b" strokeWidth="2" fill="#0f172a" />
            <line x1="120" y1="19" x2="120" y2="38" stroke="#64748b" strokeWidth="2" strokeDasharray="3 2" />
            {/* Lat Bar (Left / Right Split) */}
            <path d="M 52 46 L 75 38 L 120 38" stroke={leftColor} strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M 120 38 L 165 38 L 188 46" stroke={rightColor} strokeWidth="4" strokeLinecap="round" fill="none" />
            {/* Left & Right Grip Nodes */}
            <circle cx="62" cy="43" r="6" fill={leftColor} fillOpacity={leftOpacity} />
            <circle cx="178" cy="43" r="6" fill={rightColor} fillOpacity={rightOpacity} />
            {/* Downward Pull Force Arrows */}
            <path d="M 62 56 L 62 84 M 56 78 L 62 84 L 68 78" stroke={leftColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 178 56 L 178 84 M 172 78 L 178 84 L 184 78" stroke={rightColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Center Torso Reference */}
            <circle cx="120" cy="64" r="7" stroke="#475569" strokeWidth="2" fill="none" />
            <path d="M 104 94 Q 120 76 136 94" stroke="#475569" strokeWidth="2" fill="none" />
          </>
        );

      case 'seated_row':
        return (
          <>
            {/* Horizontal Cable from Left Pulley */}
            <circle cx="28" cy="55" r="6" stroke="#64748b" strokeWidth="2" fill="#0f172a" />
            <line x1="34" y1="55" x2="96" y2="55" stroke="#64748b" strokeWidth="2" strokeDasharray="3 2" />
            {/* V-Grip / Row Bar */}
            <path d="M 96 55 L 114 36" stroke={leftColor} strokeWidth="4" strokeLinecap="round" />
            <path d="M 96 55 L 114 74" stroke={rightColor} strokeWidth="4" strokeLinecap="round" />
            <circle cx="114" cy="36" r="6" fill={leftColor} fillOpacity={leftOpacity} />
            <circle cx="114" cy="74" r="6" fill={rightColor} fillOpacity={rightOpacity} />
            {/* Horizontal Pull Arrows (Rightward toward torso) */}
            <path d="M 126 36 L 158 36 M 152 30 L 158 36 L 152 42" stroke={leftColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 126 74 L 158 74 M 152 68 L 158 74 L 152 80" stroke={rightColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Seated Torso Silhouette */}
            <circle cx="188" cy="34" r="7" stroke="#475569" strokeWidth="2" fill="none" />
            <path d="M 188 44 L 188 78 L 154 78" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </>
        );

      case 'straight_arm_pulldown':
        return (
          <>
            {/* High Pulley */}
            <circle cx="52" cy="18" r="5" stroke="#64748b" strokeWidth="2" fill="#0f172a" />
            <line x1="56" y1="22" x2="105" y2="42" stroke="#64748b" strokeWidth="2" strokeDasharray="3 2" />
            {/* Straight Bar Dual Grips */}
            <line x1="94" y1="36" x2="116" y2="48" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
            <circle cx="94" cy="36" r="6" fill={leftColor} fillOpacity={leftOpacity} />
            <circle cx="116" cy="48" r="6" fill={rightColor} fillOpacity={rightOpacity} />
            {/* Curved Arc Sweep Downward */}
            <path d="M 92 48 Q 84 72 104 88 M 98 88 L 104 88 L 104 82" stroke={leftColor} strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <path d="M 118 58 Q 112 78 130 92 M 124 92 L 130 92 L 130 86" stroke={rightColor} strokeWidth="2.5" strokeLinecap="round" fill="none" />
            {/* Standing Hinged Torso */}
            <circle cx="164" cy="32" r="7" stroke="#475569" strokeWidth="2" fill="none" />
            <path d="M 160 42 L 170 88" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
          </>
        );

      case 'tricep_pushdown':
        return (
          <>
            {/* High Pulley & Rope */}
            <circle cx="120" cy="14" r="5" stroke="#64748b" strokeWidth="2" fill="#0f172a" />
            <line x1="120" y1="19" x2="120" y2="38" stroke="#64748b" strokeWidth="2" />
            {/* V-Rope Split */}
            <path d="M 120 38 L 92 58" stroke={leftColor} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 120 38 L 148 58" stroke={rightColor} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="92" cy="58" r="6" fill={leftColor} fillOpacity={leftOpacity} />
            <circle cx="148" cy="58" r="6" fill={rightColor} fillOpacity={rightOpacity} />
            {/* Downward Push Arrows (Zone B Palm Push) */}
            <path d="M 92 68 L 92 94 M 86 88 L 92 94 L 98 88" stroke={leftColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 148 68 L 148 94 M 142 88 L 148 94 L 154 88" stroke={rightColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );

      case 'chest_press_machine':
        return (
          <>
            {/* Machine Backrest */}
            <rect x="112" y="24" width="16" height="62" rx="6" stroke="#475569" strokeWidth="2" fill="#0f172a" />
            {/* Left & Right Press Lever Arms */}
            <path d="M 96 34 L 76 55 L 96 76" stroke={leftColor} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 144 34 L 164 55 L 144 76" stroke={rightColor} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="76" cy="55" r="6" fill={leftColor} fillOpacity={leftOpacity} />
            <circle cx="164" cy="55" r="6" fill={rightColor} fillOpacity={rightOpacity} />
            {/* Outward Push Arrows */}
            <path d="M 64 55 L 36 55 M 42 49 L 36 55 L 42 61" stroke={leftColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 176 55 L 204 55 M 198 49 L 204 55 L 198 61" stroke={rightColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );

      case 'shoulder_press_machine':
        return (
          <>
            {/* Converging Overhead Press Arms */}
            <path d="M 64 62 L 88 52" stroke={leftColor} strokeWidth="4" strokeLinecap="round" />
            <path d="M 176 62 L 152 52" stroke={rightColor} strokeWidth="4" strokeLinecap="round" />
            <circle cx="76" cy="57" r="6" fill={leftColor} fillOpacity={leftOpacity} />
            <circle cx="164" cy="57" r="6" fill={rightColor} fillOpacity={rightOpacity} />
            {/* Upward Converging Press Arrows */}
            <path d="M 76 46 L 90 20 M 83 22 L 90 20 L 93 27" stroke={leftColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 164 46 L 150 20 M 147 27 L 150 20 L 157 22" stroke={rightColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Head/Shoulders Silhouette */}
            <circle cx="120" cy="64" r="7" stroke="#475569" strokeWidth="2" fill="none" />
            <path d="M 98 92 Q 120 76 142 92" stroke="#475569" strokeWidth="2" fill="none" />
          </>
        );

      case 'cable_curl_face_pull':
        return (
          <>
            {/* Dual Cable Towers */}
            <line x1="36" y1="20" x2="36" y2="90" stroke="#475569" strokeWidth="2.5" />
            <line x1="204" y1="20" x2="204" y2="90" stroke="#475569" strokeWidth="2.5" />
            {/* Dual Cables to Handles */}
            <line x1="36" y1="45" x2="82" y2="55" stroke="#64748b" strokeWidth="2" strokeDasharray="3 2" />
            <line x1="204" y1="45" x2="158" y2="55" stroke="#64748b" strokeWidth="2" strokeDasharray="3 2" />
            <circle cx="82" cy="55" r="6" fill={leftColor} fillOpacity={leftOpacity} />
            <circle cx="158" cy="55" r="6" fill={rightColor} fillOpacity={rightOpacity} />
            {/* Inward/Upward Curl Arrows */}
            <path d="M 88 46 L 106 32 M 100 31 L 106 32 L 105 38" stroke={leftColor} strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <path d="M 152 46 L 134 32 M 135 38 L 134 32 L 140 31" stroke={rightColor} strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <circle cx="120" cy="55" r="7" stroke="#475569" strokeWidth="2" fill="none" />
          </>
        );

      case 'smith_bench_press':
      case 'smith_overhead_press':
        return (
          <>
            {/* Vertical Smith Guide Rails */}
            <line x1="56" y1="14" x2="56" y2="96" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
            <line x1="184" y1="14" x2="184" y2="96" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
            {/* Linear Bearings */}
            <rect x="51" y="47" width="10" height="16" rx="2" fill="#64748b" />
            <rect x="179" y="47" width="10" height="16" rx="2" fill="#64748b" />
            {/* Guided Barbell (Left / Right Split) */}
            <line x1="42" y1="55" x2="120" y2="55" stroke={leftColor} strokeWidth="3.5" />
            <line x1="120" y1="55" x2="198" y2="55" stroke={rightColor} strokeWidth="3.5" />
            <circle cx="86" cy="55" r="6" fill={leftColor} fillOpacity={leftOpacity} />
            <circle cx="154" cy="55" r="6" fill={rightColor} fillOpacity={rightOpacity} />
            {/* Upward Press Arrows */}
            <path d="M 86 44 L 86 20 M 80 26 L 86 20 L 92 26" stroke={leftColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 154 44 L 154 20 M 148 26 L 154 20 L 160 26" stroke={rightColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );

      case 'barbell_bench_press':
      case 'barbell_smith_row':
        return (
          <>
            {/* Free Barbell + Weight Plates */}
            <rect x="34" y="38" width="8" height="34" rx="2" fill="#64748b" />
            <rect x="44" y="42" width="6" height="26" rx="2" fill="#475569" />
            <rect x="190" y="42" width="6" height="26" rx="2" fill="#475569" />
            <rect x="198" y="38" width="8" height="34" rx="2" fill="#64748b" />
            <line x1="50" y1="55" x2="120" y2="55" stroke={leftColor} strokeWidth="3.5" />
            <line x1="120" y1="55" x2="190" y2="55" stroke={rightColor} strokeWidth="3.5" />
            <circle cx="88" cy="55" r="6" fill={leftColor} fillOpacity={leftOpacity} />
            <circle cx="152" cy="55" r="6" fill={rightColor} fillOpacity={rightOpacity} />
            {/* Vertical Force Arrows */}
            <path d="M 88 44 L 88 22 M 82 28 L 88 22 L 94 28" stroke={leftColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 152 44 L 152 22 M 146 28 L 152 22 L 158 28" stroke={rightColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );

      case 'pull_ups':
        return (
          <>
            {/* Fixed Pull-Up Bar & Uprights */}
            <line x1="48" y1="22" x2="48" y2="92" stroke="#475569" strokeWidth="2.5" />
            <line x1="192" y1="22" x2="192" y2="92" stroke="#475569" strokeWidth="2.5" />
            <line x1="48" y1="28" x2="120" y2="28" stroke={leftColor} strokeWidth="4" />
            <line x1="120" y1="28" x2="192" y2="28" stroke={rightColor} strokeWidth="4" />
            <circle cx="82" cy="28" r="6" fill={leftColor} fillOpacity={leftOpacity} />
            <circle cx="158" cy="28" r="6" fill={rightColor} fillOpacity={rightOpacity} />
            {/* Body Lifting Upward Arrows */}
            <path d="M 82 68 L 82 40 M 76 46 L 82 40 L 88 46" stroke={leftColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 158 68 L 158 40 M 152 46 L 158 40 L 164 46" stroke={rightColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="120" cy="60" r="7" stroke="#475569" strokeWidth="2" fill="none" />
          </>
        );

      case 'barbell_deadlift':
      default:
        return (
          <>
            {/* Floor Line */}
            <line x1="24" y1="92" x2="216" y2="92" stroke="#334155" strokeWidth="2" />
            {/* Large 45lb Bumper Plates */}
            <rect x="34" y="48" width="10" height="44" rx="3" fill="#64748b" />
            <rect x="196" y="48" width="10" height="44" rx="3" fill="#64748b" />
            {/* Barbell Near Shins */}
            <line x1="44" y1="70" x2="120" y2="70" stroke={leftColor} strokeWidth="3.5" />
            <line x1="120" y1="70" x2="196" y2="70" stroke={rightColor} strokeWidth="3.5" />
            <circle cx="86" cy="70" r="6" fill={leftColor} fillOpacity={leftOpacity} />
            <circle cx="154" cy="70" r="6" fill={rightColor} fillOpacity={rightOpacity} />
            {/* Upward Hip-Hinge Pull Arrows */}
            <path d="M 86 58 L 86 28 M 80 34 L 86 28 L 92 34" stroke={leftColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M 154 58 L 154 28 M 148 34 L 154 28 L 160 34" stroke={rightColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );
    }
  };

  return (
    <div
      data-vector-exercise-id={exerciseId}
      style={{
        backgroundColor: '#0b1120',
        border: '1px solid rgba(148, 163, 184, 0.14)',
        borderRadius: '14px',
        padding: '10px 14px',
        marginBottom: '4px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '2px' }}>
          {mode === 'A' ? t.vectorModeA : t.vectorModeB}
        </div>
        <div style={{ fontSize: '15px', fontWeight: 700, color: '#f8fafc', marginBottom: '6px' }}>
          {exerciseName}
        </div>
        <span
          style={{
            display: 'inline-block',
            fontSize: '11px',
            fontWeight: 600,
            padding: '2px 8px',
            borderRadius: '999px',
            backgroundColor: primaryZone === 'A' ? 'rgba(56, 189, 248, 0.15)' : 'rgba(249, 115, 22, 0.15)',
            color: primaryZone === 'A' ? '#38bdf8' : '#fb923c',
          }}
        >
          {t.vectorPrimarySensor}：{primaryZone === 'A' ? t.zoneAPull : t.zoneBPush}
        </span>
      </div>

      <svg
        viewBox="0 0 240 105"
        role="img"
        style={{ width: 'min(175px, 48%)', height: 'auto', maxHeight: '78px', flexShrink: 0 }}
        aria-label={exerciseName}
      >
        {renderVectorPaths()}
      </svg>
    </div>
  );
};
