import { useState } from 'react';
import { BIOMECHANICS } from '../ble/gattCodec';
import { formatShortDate, translateExercise, TRANSLATIONS } from '../i18n/translations';
import type { Language, SetSummary } from '../types/telemetry';

interface AsiTrendChartProps {
  history: SetSummary[];
  language: Language;
}

export function AsiTrendChart({ history, language }: AsiTrendChartProps) {
  const ordered = [...history].slice(0, 12).reverse();
  const [activeIdx, setActiveIdx] = useState<number>(Math.max(0, ordered.length - 1));
  const t = TRANSLATIONS[language];

  if (ordered.length === 0) {
    return (
      <div style={{ padding: '18px', textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
        {t.chartNoHistory}
      </div>
    );
  }

  const safeIdx = Math.min(activeIdx, ordered.length - 1);
  const activeItem = ordered[safeIdx];

  const width = 360;
  const height = 170;
  const padLeft = 34;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxAsi = Math.max(22, ...ordered.map((s) => s.avgAsiPct + 3));
  const yMax = Math.ceil(maxAsi / 5) * 5;

  const points = ordered.map((s, idx) => {
    const x =
      ordered.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (ordered.length - 1)) * plotW;
    const y = padTop + plotH - (s.avgAsiPct / yMax) * plotH;
    return { x, y, item: s };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const limitY = padTop + plotH - (BIOMECHANICS.ASI_THRESHOLD_PCT / yMax) * plotH;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{
          width: '100%',
          height: 'auto',
          display: 'block',
          background: '#090b10',
          borderRadius: '14px',
          border: '1px solid rgba(255,255,255,0.06)',
        }}
        role="img"
        aria-label={t.asiTrendHeading}
      >
        <defs>
          <linearGradient id="asiAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 10, 20].map((tick) => {
          if (tick > yMax) return null;
          const y = padTop + plotH - (tick / yMax) * plotH;
          return (
            <g key={tick}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#1e293b" strokeWidth="1" />
              <text x={padLeft - 5} y={y + 3} textAnchor="end" fontSize="9" fill="#7e92b5" className="tabular">
                {tick}%
              </text>
            </g>
          );
        })}

        <line
          x1={padLeft}
          y1={limitY}
          x2={width - padRight}
          y2={limitY}
          stroke="#ef4444"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        <rect
          x={width - padRight - 58}
          y={limitY - 14}
          width="56"
          height="13"
          rx="4"
          fill="rgba(11, 15, 25, 0.88)"
        />
        <text
          x={width - padRight - 5}
          y={limitY - 4.5}
          textAnchor="end"
          fontSize="8.5"
          fontWeight="700"
          fill="#fb7185"
        >
          {t.limit15Text}
        </text>

        {areaPath && <path d={areaPath} fill="url(#asiAreaGrad)" />}
        {points.length > 1 && (
          <path d={linePath} fill="none" stroke="#22d3ee" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {points.map((pt, idx) => {
          const overLimit = pt.item.avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT;
          const isSelected = idx === safeIdx;
          const showLabel =
            idx === 0 || idx === points.length - 1 || (points.length <= 7 && idx % 2 === 0);

          return (
            <g key={pt.item.id} style={{ cursor: 'pointer' }} onClick={() => setActiveIdx(idx)}>
              <circle cx={pt.x} cy={pt.y} r={isSelected ? 7 : 5} fill="transparent" />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isSelected ? 4.8 : 3.4}
                fill={overLimit ? '#ef4444' : '#10b981'}
                stroke={isSelected ? '#ffffff' : '#0b0f19'}
                strokeWidth={isSelected ? '1.6' : '1.2'}
              />
              {showLabel && (
                <text
                  x={pt.x}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="8.5"
                  fill={idx === points.length - 1 ? '#22d3ee' : '#7e92b5'}
                  fontWeight={idx === points.length - 1 ? '700' : '500'}
                >
                  {idx === points.length - 1
                    ? t.chartNow
                    : formatShortDate(pt.item.dateIso, pt.item.displayDate, language)}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {activeItem && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 11px',
            borderRadius: '10px',
            background: '#090b10',
            border: '1px solid rgba(255,255,255,0.08)',
            fontSize: '11px',
          }}
        >
          <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
            {formatShortDate(activeItem.dateIso, activeItem.displayDate, language)} ·{' '}
            {translateExercise(activeItem.exerciseName, language)} (
            {language === 'zh-Hant' ? `模式 ${activeItem.mode}` : `Mode ${activeItem.mode}`})
          </span>
          <span
            className="tabular"
            style={{
              fontWeight: 800,
              color:
                activeItem.avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT ? '#fb7185' : '#34d399',
              whiteSpace: 'nowrap',
            }}
          >
            {t.avgAsiLabel} {activeItem.avgAsiPct.toFixed(1)}%
          </span>
        </div>
      )}
    </div>
  );
}
