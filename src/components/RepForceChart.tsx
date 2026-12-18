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
          padding: '24px 14px',
          textAlign: 'center',
          fontSize: '12.5px',
          color: 'var(--text-muted)',
          background: '#020617',
          borderRadius: '14px',
          border: '1px dashed var(--border-subtle)',
        }}
      >
        {t.chartNoReps}
      </div>
    );
  }

  const width = 520;
  const height = 216;
  const padLeft = 40;
  const padRight = 14;
  const padTop = 28;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxForce = Math.max(
    120,
    ...reps.flatMap((r) => [r.avgLeftN, r.avgRightN, r.peakLeftN, r.peakRightN])
  );
  const yMax = Math.ceil(maxForce / 40) * 40;
  const yTicks = [0, Math.round(yMax * 0.5), yMax];

  const groupW = plotW / reps.length;
  const barW = Math.max(6, Math.min(18, groupW * 0.34));
  const barGap = Math.max(2, Math.min(5, groupW * 0.08));

  const inspectedRep =
    selectedRep !== null
      ? reps.find((r) => r.repNumber === selectedRep) ?? null
      : reps.find((r) => r.exceededAsi) ?? reps[reps.length - 1];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
        <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
            <span style={{ width: 10, height: 10, borderRadius: 2.5, background: '#38BDF8', display: 'inline-block' }} />
            {t.chartLeftLegend}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
            <span style={{ width: 10, height: 10, borderRadius: 2.5, background: '#F97316', display: 'inline-block' }} />
            {t.chartRightLegend}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#FDA4AF' }}>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 2.5,
                background: 'rgba(244, 63, 94, 0.38)',
                border: '1px solid #F43F5E',
                display: 'inline-block',
              }}
            />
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
          background: '#020617',
          borderRadius: '14px',
          border: '1px solid rgba(148, 163, 184, 0.16)',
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
                stroke="#1E293B"
                strokeWidth="1"
                strokeDasharray={tick === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 7}
                y={y + 3.5}
                textAnchor="end"
                fontSize="11"
                fill="#94A3B8"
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
          const topBarY = Math.min(leftY, rightY);

          return (
            <g
              key={rep.repNumber}
              role="button"
              tabIndex={0}
              aria-label={
                language === 'zh-Hant'
                  ? `第 ${rep.repNumber} 下 · 左 ${rep.avgLeftN.toFixed(0)}N · 右 ${rep.avgRightN.toFixed(0)}N`
                  : `Rep ${rep.repNumber} · L ${rep.avgLeftN.toFixed(0)}N · R ${rep.avgRightN.toFixed(0)}N`
              }
              style={{ cursor: 'pointer' }}
              onClick={() => setSelectedRep(rep.repNumber)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setSelectedRep(rep.repNumber);
                } else if (e.key === ' ') {
                  e.preventDefault();
                }
              }}
              onKeyUp={(e) => {
                if (e.key === ' ') {
                  setSelectedRep(rep.repNumber);
                }
              }}
            >
              <rect
                x={cx - groupW * 0.46}
                y={padTop - 4}
                width={groupW * 0.92}
                height={plotH + 26}
                fill="transparent"
              />

              {rep.exceededAsi && (
                <rect
                  x={cx - groupW * 0.44}
                  y={padTop - 2}
                  width={groupW * 0.88}
                  height={plotH + 2}
                  rx="5"
                  fill="rgba(244, 63, 94, 0.14)"
                  stroke="rgba(244, 63, 94, 0.5)"
                  strokeWidth="1"
                />
              )}

              {isSelected && (
                <rect
                  x={cx - groupW * 0.44}
                  y={padTop - 2}
                  width={groupW * 0.88}
                  height={plotH + 2}
                  rx="5"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="1.5"
                />
              )}

              <rect
                x={leftX}
                y={leftY}
                width={barW}
                height={Math.max(3, leftH)}
                rx="2.5"
                fill="#38BDF8"
              />
              <rect
                x={rightX}
                y={rightY}
                width={barW}
                height={Math.max(3, rightH)}
                rx="2.5"
                fill={rep.exceededAsi ? '#F43F5E' : '#F97316'}
              />

              {rep.exceededAsi && (
                <circle
                  cx={cx}
                  cy={padTop - 10}
                  r="3.8"
                  fill="#F43F5E"
                />
              )}

              {mode === 'A' && rep.brakeCueTriggered && (
                <polygon
                  points={`${cx},${Math.max(10, topBarY - 14)} ${cx - 5},${Math.max(18, topBarY - 6)} ${cx + 5},${Math.max(18, topBarY - 6)}`}
                  fill="#F97316"
                />
              )}

              <text
                x={cx}
                y={height - 9}
                textAnchor="middle"
                fontSize="11"
                fontWeight={isSelected ? '800' : '600'}
                fill={isSelected ? '#38BDF8' : rep.exceededAsi ? '#FDA4AF' : '#94A3B8'}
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
            gap: '8px',
            padding: '10px 14px',
            borderRadius: '11px',
            background: '#020617',
            border: '1px solid var(--border-subtle)',
            fontSize: '12px',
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
              color: inspectedRep.exceededAsi ? '#FDA4AF' : '#4ADE80',
            }}
          >
            ASI{' '}
            {inspectedRep.avgAsiPct > 0
              ? `+${inspectedRep.avgAsiPct.toFixed(1)}%`
              : `${inspectedRep.avgAsiPct.toFixed(1)}%`}
            {mode === 'A' && inspectedRep.eccentricDurationSec > 0
              ? ` · ${language === 'zh-Hant' ? '離心' : 'Ecc'} ${inspectedRep.eccentricDurationSec.toFixed(1)}s`
              : ''}
          </span>
        </div>
      )}
    </div>
  );
}
