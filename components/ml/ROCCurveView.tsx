'use client';

import React from 'react';

interface ROCCurveViewProps {
  rocCurve?: { fpr: number; tpr: number; threshold: number }[];
  rocAuc?: number;
}

export default function ROCCurveView({ rocCurve, rocAuc }: ROCCurveViewProps) {
  if (!rocCurve || rocCurve.length === 0) {
    return (
      <div className="inline-block bg-[#FDFDF9] border border-[#111111] p-4 text-center font-mono text-xs text-[#777777]">
        No ROC curve coordinates recorded for this model.
      </div>
    );
  }

  const points = rocCurve;
  const size = 260;
  const padding = 35;
  const plotSize = size - 2 * padding;

  const toX = (fpr: number) => padding + fpr * plotSize;
  const toY = (tpr: number) => padding + (1 - tpr) * plotSize;

  const pathD = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(p.fpr)} ${toY(p.tpr)}`)
    .join(' ');

  const areaD = `${pathD} L ${toX(1)} ${toY(0)} L ${toX(0)} ${toY(0)} Z`;

  return (
    <div className="inline-block bg-white border border-[#111111] p-3 shadow-[2px_2px_0px_#111111]">
      <div className="text-xs font-bold uppercase tracking-wider text-[#111111] mb-2 flex items-center justify-between">
        <span>ROC DISCRIMINATION CURVE</span>
        <span className="px-1.5 py-0.5 bg-[#FFE500] text-[#111111] font-mono font-bold text-[10px] border border-black">
          AUC = {rocAuc !== undefined ? rocAuc.toFixed(3) : '—'}
        </span>
      </div>

      <svg width={size} height={size} className="overflow-visible font-mono text-[9px]">
        {/* Shaded Area under curve */}
        <path d={areaD} fill="rgba(39, 201, 138, 0.25)" />

        {/* Diagonal Chance Line (Reference Diagonal) */}
        <line
          x1={toX(0)}
          y1={toY(0)}
          x2={toX(1)}
          y2={toY(1)}
          stroke="#999999"
          strokeWidth={1}
          strokeDasharray="3 3"
        />

        {/* Axes */}
        <line x1={toX(0)} y1={toY(0)} x2={toX(1)} y2={toY(0)} stroke="#111111" strokeWidth={1.2} />
        <line x1={toX(0)} y1={toY(0)} x2={toX(0)} y2={toY(1)} stroke="#111111" strokeWidth={1.2} />

        {/* ROC Curve Path */}
        <path d={pathD} fill="none" stroke="#111111" strokeWidth={2} />

        {/* Points */}
        {points.map((p, idx) => (
          <circle
            key={idx}
            cx={toX(p.fpr)}
            cy={toY(p.tpr)}
            r={3}
            fill="#FFE500"
            stroke="#111111"
            strokeWidth={1}
          />
        ))}

        {/* Labels */}
        <text x={size / 2} y={size - 8} textAnchor="middle" fill="#111111" fontWeight="bold">
          False Positive Rate (1 - Specificity)
        </text>
        <text
          x={-size / 2}
          y={12}
          transform="rotate(-90)"
          textAnchor="middle"
          fill="#111111"
          fontWeight="bold"
        >
          True Positive Rate (Sensitivity)
        </text>
      </svg>
    </div>
  );
}
