import React, { useState } from 'react';

interface DataPoint {
  label: string;
  value: number;
  secondaryValue?: number;
}

interface ChartTrendProps {
  title: string;
  data: DataPoint[];
  primaryColor?: string;
  secondaryColor?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  unit?: string;
  height?: number;
}

export const ChartTrend: React.FC<ChartTrendProps> = ({
  title,
  data,
  primaryColor = '#f59e0b', // Amber-500
  secondaryColor = '#38bdf8', // Sky-400
  primaryLabel = 'القيمة',
  secondaryLabel,
  unit = '',
  height = 200,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxValue = Math.max(
    ...data.map((d) => Math.max(d.value, d.secondaryValue ?? 0)),
    10
  );

  const width = 600;
  const paddingX = 40;
  const paddingY = 30;
  const chartWidth = width - paddingX * 2;
  const chartHeight = height - paddingY * 2;

  const points = data.map((d, i) => {
    const x = paddingX + (i / (data.length - 1 || 1)) * chartWidth;
    const y = height - paddingY - (d.value / maxValue) * chartHeight;
    return { x, y, ...d };
  });

  const secondaryPoints = secondaryLabel
    ? data.map((d, i) => {
        const x = paddingX + (i / (data.length - 1 || 1)) * chartWidth;
        const y = height - paddingY - ((d.secondaryValue || 0) / maxValue) * chartHeight;
        return { x, y, ...d };
      })
    : [];

  const linePath = points.reduce((acc, p, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`, '');
  const areaPath = points.length > 0 ? `${linePath} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z` : '';

  const secondaryLinePath = secondaryPoints.reduce(
    (acc, p, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`,
    ''
  );

  return (
    <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
      {/* Chart Header */}
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-slate-100">{title}</h4>
          <p className="text-xs text-slate-400">تحديث لحظي لبيانات المنصة</p>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: primaryColor }} />
            <span className="text-slate-300">{primaryLabel}</span>
          </div>
          {secondaryLabel && (
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: secondaryColor }} />
              <span className="text-slate-300">{secondaryLabel}</span>
            </div>
          )}
        </div>
      </div>

      {/* SVG Container */}
      <div className="relative w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible select-none">
          <defs>
            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={primaryColor} stopOpacity="0.25" />
              <stop offset="100%" stopColor={primaryColor} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
            const y = height - paddingY - ratio * chartHeight;
            return (
              <g key={i}>
                <line
                  x1={paddingX}
                  y1={y}
                  x2={width - paddingX}
                  y2={y}
                  stroke="#334155"
                  strokeDasharray="4 4"
                  strokeOpacity="0.4"
                />
                <text
                  x={width - paddingX + 6}
                  y={y + 4}
                  fill="#64748b"
                  fontSize="10"
                  textAnchor="start"
                  className="font-mono"
                >
                  {Math.round(maxValue * ratio)}
                </text>
              </g>
            );
          })}

          {/* Fill Area */}
          <path d={areaPath} fill="url(#areaGradient)" />

          {/* Secondary Line */}
          {secondaryLabel && (
            <path
              d={secondaryLinePath}
              fill="none"
              stroke={secondaryColor}
              strokeWidth="2.5"
              strokeDasharray="3 3"
            />
          )}

          {/* Primary Line */}
          <path d={linePath} fill="none" stroke={primaryColor} strokeWidth="3" strokeLinecap="round" />

          {/* Hover and points */}
          {points.map((p, i) => (
            <g key={i} onMouseEnter={() => setHoveredIdx(i)} onMouseLeave={() => setHoveredIdx(null)}>
              <circle
                cx={p.x}
                cy={p.y}
                r={hoveredIdx === i ? 6 : 4}
                fill={primaryColor}
                stroke="#0f172a"
                strokeWidth="2"
                className="cursor-pointer transition-all duration-150"
              />
              <text
                x={p.x}
                y={height - 10}
                fill={hoveredIdx === i ? '#f8fafc' : '#94a3b8'}
                fontSize="11"
                textAnchor="middle"
                className="font-medium"
              >
                {p.label}
              </text>
            </g>
          ))}
        </svg>

        {/* Floating Tooltip */}
        {hoveredIdx !== null && points[hoveredIdx] && (
          <div
            className="absolute top-2 left-1/2 -translate-x-1/2 bg-slate-950 border border-slate-700 px-3 py-1.5 rounded-xl shadow-xl text-xs flex items-center gap-3 pointer-events-none animate-in fade-in zoom-in-95"
          >
            <span className="font-bold text-amber-400">
              {points[hoveredIdx].label}: {points[hoveredIdx].value.toLocaleString('ar-EG')} {unit}
            </span>
            {secondaryLabel && points[hoveredIdx].secondaryValue !== undefined && (
              <span className="text-sky-400 border-r border-slate-700 pr-2">
                {secondaryLabel}: {points[hoveredIdx].secondaryValue?.toLocaleString('ar-EG')} {unit}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
