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
      <div style={{ padding: '20px', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-muted)' }}>
        {t.chartNoHistory}
      </div>
    );
  }

  const safeIdx = Math.min(activeIdx, ordered.length - 1);
  const activeItem = ordered[safeIdx];

  const width = 520;
  const height = 198;
  const padLeft = 42;
  const padRight = 20;
  const padTop = 22;
  const padBottom = 30;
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{
          width: '100%',
          height: 'auto',
          display: 'block',
          background: '#020617',
          borderRadius: '14px',
          border: '1px solid rgba(148, 163, 184, 0.16)',
        }}
        role="img"
        aria-label={t.asiTrendHeading}
      >
        <defs>
          <linearGradient id="asiAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 10, 20].map((tick) => {
          if (tick > yMax) return null;
          const y = padTop + plotH - (tick / yMax) * plotH;
          return (
            <g key={tick}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#1E293B" strokeWidth="1" />
              <text x={padLeft - 7} y={y + 3.5} textAnchor="end" fontSize="11" fill="#94A3B8" className="tabular">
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
          stroke="#F43F5E"
          strokeWidth="1.4"
          strokeDasharray="5 4"
        />
        <rect
          x={width - padRight - 72}
          y={limitY - 17}
          width="70"
          height="15"
          rx="4"
          fill="rgba(2, 6, 23, 0.92)"
        />
        <text
          x={width - padRight - 6}
          y={limitY - 5.5}
          textAnchor="end"
          fontSize="10"
          fontWeight="700"
          fill="#FDA4AF"
        >
          {t.limit15Text}
        </text>

        {areaPath && <path d={areaPath} fill="url(#asiAreaGrad)" />}
        {points.length > 1 && (
          <path d={linePath} fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {points.map((pt, idx) => {
          const overLimit = pt.item.avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT;
          const isSelected = idx === safeIdx;
          const showLabel =
            idx === 0 || idx === points.length - 1 || (points.length <= 8 && idx % 2 === 0);

          return (
            <g
              key={pt.item.id}
              role="button"
              tabIndex={0}
              aria-label={
                language === 'zh-Hant'
                  ? `第 ${idx + 1} 筆紀錄 · ASI ${pt.item.avgAsiPct.toFixed(1)}%`
                  : `Session ${idx + 1} · ASI ${pt.item.avgAsiPct.toFixed(1)}%`
              }
              style={{ cursor: 'pointer' }}
              onClick={() => setActiveIdx(idx)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setActiveIdx(idx);
                } else if (e.key === ' ') {
                  e.preventDefault();
                }
              }}
              onKeyUp={(e) => {
                if (e.key === ' ') {
                  setActiveIdx(idx);
                }
              }}
            >
              <circle cx={pt.x} cy={pt.y} r={isSelected ? 16 : 14} fill="transparent" />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isSelected ? 5.6 : 4.2}
                fill={overLimit ? '#F43F5E' : '#22C55E'}
                stroke={isSelected ? '#F8FAFC' : '#020617'}
                strokeWidth={isSelected ? '2' : '1.4'}
              />
              {showLabel && (
                <text
                  x={pt.x}
                  y={height - 9}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill={idx === points.length - 1 ? '#38BDF8' : '#94A3B8'}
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
            padding: '10px 14px',
            borderRadius: '11px',
            background: '#020617',
            border: '1px solid var(--border-subtle)',
            fontSize: '12px',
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
                activeItem.avgAsiPct > BIOMECHANICS.ASI_THRESHOLD_PCT ? '#FDA4AF' : '#4ADE80',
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
