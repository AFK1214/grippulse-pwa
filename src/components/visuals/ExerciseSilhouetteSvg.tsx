interface ExerciseSilhouetteSvgProps {
  presetId: string;
  size?: number;
}

type SilhouetteKind =
  | 'pulldown'
  | 'row'
  | 'tricep'
  | 'press'
  | 'overhead'
  | 'curl_facepull'
  | 'deadlift';

function getSilhouetteKind(presetId: string): SilhouetteKind {
  switch (presetId) {
    case 'seated-cable-row':
    case 'barbell-smith-row':
      return 'row';
    case 'tricep-pushdown':
      return 'tricep';
    case 'chest-press-machine':
    case 'smith-bench-press':
    case 'barbell-bench-press':
      return 'press';
    case 'shoulder-press-machine':
    case 'smith-overhead-press':
      return 'overhead';
    case 'cable-curl-face-pull':
      return 'curl_facepull';
    case 'barbell-deadlift':
      return 'deadlift';
    case 'lat-pulldown':
    case 'straight-arm-pulldown':
    case 'pull-ups':
    default:
      return 'pulldown';
  }
}

export function ExerciseSilhouetteSvg({
  presetId,
  size = 76,
}: ExerciseSilhouetteSvgProps) {
  const kind = getSilhouetteKind(presetId);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 112 112"
      fill="none"
      aria-hidden="true"
      style={{
        flexShrink: 0,
        borderRadius: '16px',
        background: '#020617',
        border: '1px solid rgba(148, 163, 184, 0.22)',
      }}
    >
      <defs>
        <radialGradient id="targetMuscleGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#10B981" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Overhead Pulldown / Pull-ups (Lats highlighted emerald) */}
      {kind === 'pulldown' && (
        <g>
          <circle cx="56" cy="54" r="24" fill="url(#targetMuscleGlow)" />
          {/* Overhead Cable Bar */}
          <line x1="56" y1="8" x2="56" y2="20" stroke="#38BDF8" strokeWidth="2.2" strokeDasharray="3 2" />
          <path d="M22 22 L90 22" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
          {/* Head & Seat */}
          <circle cx="56" cy="36" r="8" fill="#1E293B" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="40" y="92" width="32" height="6" rx="3" fill="#334155" />
          {/* Highlighted Emerald V-Taper Lats */}
          <path d="M40 48 L72 48 L64 82 L48 82 Z" fill="#10B981" fillOpacity="0.88" stroke="#34D399" strokeWidth="1.6" />
          {/* Arms gripping bar */}
          <path d="M40 50 L26 24 M72 50 L86 24" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
          <circle cx="26" cy="22" r="4" fill="#10B981" />
          <circle cx="86" cy="22" r="4" fill="#10B981" />
        </g>
      )}

      {/* Seated Cable Row / Barbell Row (Mid-Back / Rhomboids & Lats highlighted emerald) */}
      {kind === 'row' && (
        <g>
          <circle cx="58" cy="56" r="24" fill="url(#targetMuscleGlow)" />
          {/* Cable or Barbell Handle */}
          <line x1="12" y1="58" x2="36" y2="58" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="36" cy="58" r="4.5" fill="#10B981" />
          {/* Bench / Footrest */}
          <path d="M24 88 L88 88" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
          {/* Seated Athlete Torso */}
          <circle cx="66" cy="32" r="8" fill="#1E293B" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M56 44 L76 46 L72 80 L54 80 Z" fill="#10B981" fillOpacity="0.88" stroke="#34D399" strokeWidth="1.6" />
          {/* Pulling Arm */}
          <path d="M62 48 L48 64 L36 58" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Legs */}
          <path d="M56 80 L30 82" stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
        </g>
      )}

      {/* Tricep Rope Pushdown (Triceps highlighted emerald) */}
      {kind === 'tricep' && (
        <g>
          <circle cx="64" cy="58" r="22" fill="url(#targetMuscleGlow)" />
          <line x1="34" y1="10" x2="34" y2="56" stroke="#38BDF8" strokeWidth="2.2" strokeDasharray="3 2" />
          {/* Rope End */}
          <path d="M34 56 L26 64 M34 56 L42 64" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
          {/* Standing Torso */}
          <circle cx="68" cy="26" r="8" fill="#1E293B" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M58 38 L78 38 L74 78 L60 78 Z" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.8" />
          <path d="M62 78 L60 100 M74 78 L76 100" stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
          {/* Highlighted Tricep Upper Arm + Forearm Press */}
          <path d="M60 40 L56 60" stroke="#10B981" strokeWidth="7" strokeLinecap="round" />
          <path d="M56 60 L38 62" stroke="#CBD5E1" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="38" cy="62" r="4" fill="#10B981" />
        </g>
      )}

      {/* Chest Press / Bench Press (Pectorals highlighted emerald) */}
      {kind === 'press' && (
        <g>
          <circle cx="56" cy="58" r="24" fill="url(#targetMuscleGlow)" />
          {/* Bench & Upright */}
          <rect x="22" y="76" width="68" height="7" rx="3.5" fill="#334155" />
          <line x1="36" y1="83" x2="36" y2="98" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
          <line x1="78" y1="83" x2="78" y2="98" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
          {/* Barbell Horizontal */}
          <line x1="18" y1="30" x2="94" y2="30" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
          <rect x="16" y="21" width="6" height="18" rx="2" fill="#38BDF8" />
          <rect x="90" y="21" width="6" height="18" rx="2" fill="#38BDF8" />
          {/* Supine Chest Highlighted */}
          <circle cx="30" cy="66" r="7.5" fill="#1E293B" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M40 60 L74 62 L74 75 L40 75 Z" fill="#10B981" fillOpacity="0.9" stroke="#34D399" strokeWidth="1.6" />
          {/* Arms Pressing */}
          <path d="M46 60 L44 30 M68 62 L70 30" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
          <circle cx="44" cy="30" r="3.8" fill="#10B981" />
          <circle cx="70" cy="30" r="3.8" fill="#10B981" />
        </g>
      )}

      {/* Overhead Shoulder Press (Deltoids highlighted emerald) */}
      {kind === 'overhead' && (
        <g>
          <circle cx="56" cy="46" r="24" fill="url(#targetMuscleGlow)" />
          <line x1="16" y1="20" x2="96" y2="20" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
          <rect x="14" y="12" width="6" height="16" rx="2" fill="#38BDF8" />
          <rect x="92" y="12" width="6" height="16" rx="2" fill="#38BDF8" />
          <circle cx="56" cy="38" r="8" fill="#1E293B" stroke="#CBD5E1" strokeWidth="2" />
          {/* Torso */}
          <path d="M44 52 L68 52 L64 88 L48 88 Z" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.8" />
          {/* Highlighted Deltoid Caps */}
          <circle cx="38" cy="54" r="8" fill="#10B981" stroke="#34D399" strokeWidth="1.5" />
          <circle cx="74" cy="54" r="8" fill="#10B981" stroke="#34D399" strokeWidth="1.5" />
          {/* Arms */}
          <path d="M36 48 L30 20 M76 48 L82 20" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
        </g>
      )}

      {/* Cable Curl / Face Pull (Biceps & Rear Delts highlighted emerald) */}
      {kind === 'curl_facepull' && (
        <g>
          <circle cx="54" cy="50" r="22" fill="url(#targetMuscleGlow)" />
          <line x1="14" y1="34" x2="36" y2="38" stroke="#38BDF8" strokeWidth="2.2" strokeDasharray="3 2" />
          <circle cx="66" cy="28" r="8" fill="#1E293B" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M56 40 L76 40 L74 82 L58 82 Z" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.8" />
          <path d="M60 82 L58 102 M72 82 L74 102" stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
          {/* Highlighted Biceps + Rear Delt */}
          <circle cx="58" cy="44" r="6.5" fill="#10B981" />
          <path d="M58 44 L48 56 L36 38" stroke="#10B981" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="36" cy="38" r="4" fill="#34D399" />
        </g>
      )}

      {/* Barbell Deadlift (Posterior Chain / Erectors & Glutes highlighted emerald) */}
      {kind === 'deadlift' && (
        <g>
          <circle cx="56" cy="54" r="24" fill="url(#targetMuscleGlow)" />
          {/* Floor Barbell */}
          <line x1="16" y1="86" x2="96" y2="86" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
          <circle cx="20" cy="86" r="10" fill="#1E293B" stroke="#38BDF8" strokeWidth="3" />
          <circle cx="92" cy="86" r="10" fill="#1E293B" stroke="#38BDF8" strokeWidth="3" />
          {/* Hinged Athlete */}
          <circle cx="42" cy="28" r="7.5" fill="#1E293B" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M46 36 L76 54 L70 68 L42 46 Z" fill="#10B981" fillOpacity="0.9" stroke="#34D399" strokeWidth="1.6" />
          {/* Legs & Arms gripping bar */}
          <path d="M72 64 L64 82 L70 100" stroke="#64748B" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M46 42 L48 84" stroke="#CBD5E1" strokeWidth="4.8" strokeLinecap="round" />
          <circle cx="48" cy="84" r="4" fill="#10B981" />
        </g>
      )}
    </svg>
  );
}
