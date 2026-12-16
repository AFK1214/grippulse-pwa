import { useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations';
import type { HardwareMode, Language, RepMetric } from '../types/telemetry';

interface RepForceChartProps {
  reps: RepMetric[];
  mode: HardwareMode;
  language: Language;
}

export function RepForceChart({ reps, mode, language }: RepForceChartProps) {
  const [selectedRep, setSelectedRep] = useState<number | null>(null);
  const t = TRANSLATIONS[language];

  if (reps.length === 0) {
    return (
      <div
        style={{
          padding: '22px 12px',
          textAlign: 'center',
          fontSize: '12px',
          color: 'var(--text-muted)',
          background: '#0b0f19',
          borderRadius: '12px',
          border: '1px dashed var(--border-subtle)',
        }}
      >
        {t.chartNoReps}
      </div>
    );
  }

  const width = 360;
  const height = 192;
  const padLeft = 34;
  const padRight = 10;
  const padTop = 24;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxForce = Math.max(
    120,
    ...reps.flatMap((r) => [r.avgLeftN, r.avgRightN, r.peakLeftN, r.peakRightN])
  );
  const yMax = Math.ceil(maxForce / 40) * 40;
  const yTicks = [0, Math.round(yMax * 0.5), yMax];

  const groupW = plotW / reps.length;
  const barW = Math.max(4, Math.min(12, groupW * 0.34));
  const barGap = Math.max(1.5, Math.min(4, groupW * 0.08));

  const inspectedRep =
    selectedRep !== null
      ? reps.find((r) => r.repNumber === selectedRep) ?? null
      : reps.find((r) => r.exceededAsi) ?? reps[reps.length - 1];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--text-secondary)' }}>
            <span style={{ width: 9, height: 9, borderRadius: 2, background: '#22d3ee', display: 'inline-block' }} />
            {t.chartLeftLegend}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--text-secondary)' }}>
            <span style={{ width: 9, height: 9, borderRadius: 2, background: '#f59e0b', display: 'inline-block' }} />
            {t.chartRightLegend}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#fca5a5' }}>
            <span style={{ width: 9, height: 9, borderRadius: 2, background: 'rgba(239,68,68,0.45)', border: '1px solid #ef4444', display: 'inline-block' }} />
            {t.chartAsiOverLegend}
          </span>
        </div>
      </div>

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
        aria-label={t.perRepForceHeading}
      >
        {yTicks.map((tick) => {
          const y = padTop + plotH - (tick / yMax) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#1e293b"
                strokeWidth="1"
                strokeDasharray={tick === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 5}
                y={y + 3}
                textAnchor="end"
                fontSize="9"
                fill="#7e92b5"
                className="tabular"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {reps.map((rep, idx) => {
          const cx = padLeft + idx * groupW + groupW / 2;
          const leftH = (rep.avgLeftN / yMax) * plotH;
          const rightH = (rep.avgRightN / yMax) * plotH;
          const leftX = cx - barGap / 2 - barW;
          const rightX = cx + barGap / 2;
          const leftY = padTop + plotH - leftH;
          const rightY = padTop + plotH - rightH;
          const isSelected = inspectedRep?.repNumber === rep.repNumber;

          return (
            <g
              key={rep.repNumber}
              style={{ cursor: 'pointer' }}
              onClick={() => setSelectedRep(rep.repNumber)}
            >
              {rep.exceededAsi && (
                <rect
                  x={cx - groupW * 0.44}
                  y={padTop - 2}
                  width={groupW * 0.88}
                  height={plotH + 2}
                  rx="4"
                  fill="rgba(239, 68, 68, 0.14)"
                  stroke="rgba(239, 68, 68, 0.45)"
                  strokeWidth="0.8"
                />
              )}

              {isSelected && (
                <rect
                  x={cx - groupW * 0.44}
                  y={padTop - 2}
                  width={groupW * 0.88}
                  height={plotH + 2}
                  rx="4"
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="1.2"
                />
              )}

              <rect
                x={leftX}
                y={leftY}
                width={barW}
                height={Math.max(2, leftH)}
                rx="2"
                fill="#22d3ee"
              />
              <rect
                x={rightX}
                y={rightY}
                width={barW}
                height={Math.max(2, rightH)}
                rx="2"
                fill={rep.exceededAsi ? '#ef4444' : '#f59e0b'}
              />

              {rep.exceededAsi && (
                <text
                  x={cx}
                  y={padTop - 7}
                  textAnchor="middle"
                  fontSize="7.5"
                  fontWeight="700"
                  fill="#fca5a5"
                >
                  !
                </text>
              )}

              {mode === 'A' && rep.brakeCueTriggered && (
                <text
                  x={cx}
                  y={Math.min(leftY, rightY) - 4}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="800"
                  fill="#fbbf24"
                >
                  ⚠
                </text>
              )}

              <text
                x={cx}
                y={height - 9}
                textAnchor="middle"
                fontSize="9"
                fontWeight={isSelected ? '800' : '600'}
                fill={isSelected ? '#22d3ee' : rep.exceededAsi ? '#fca5a5' : '#94a3b8'}
                className="tabular"
              >
                {rep.repNumber}
              </text>
            </g>
          );
        })}
      </svg>

      {inspectedRep && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '6px',
            padding: '8px 11px',
            borderRadius: '10px',
            background: '#090b10',
            border: '1px solid rgba(255,255,255,0.08)',
            fontSize: '11px',
          }}
        >
          <span className="tabular" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
            {language === 'zh-Hant' ? `第 ${inspectedRep.repNumber} 下` : `Rep #${inspectedRep.repNumber}`} ·{' '}
            {language === 'zh-Hant' ? '左' : 'L'}: {inspectedRep.avgLeftN.toFixed(1)} N ·{' '}
            {language === 'zh-Hant' ? '右' : 'R'}: {inspectedRep.avgRightN.toFixed(1)} N
          </span>
          <span
            className="tabular"
            style={{
              fontWeight: 800,
              color: inspectedRep.exceededAsi ? '#fb7185' : '#34d399',
            }}
          >
            ASI {inspectedRep.avgAsiPct > 0 ? `+${inspectedRep.avgAsiPct.toFixed(1)}%` : `${inspectedRep.avgAsiPct.toFixed(1)}%`}
            {mode === 'A' && inspectedRep.eccentricDurationSec > 0
              ? ` · ${language === 'zh-Hant' ? '離心' : 'Ecc'} ${inspectedRep.eccentricDurationSec.toFixed(1)}s`
              : ''}
          </span>
        </div>
      )}
    </div>
  );
}
