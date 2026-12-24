'use client';

/** Lightweight premium SVG charts — no external chart dependencies. */

import { useMemo, useState } from 'react';

function niceMax(v: number): number {
  if (v <= 0) return 10;
  const mag = Math.pow(10, Math.floor(Math.log10(v)));
  const norm = v / mag;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  return nice * mag;
}

const compact = (v: number): string =>
  v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : v >= 1000 ? `${Math.round(v / 1000)}K` : String(v);

export function LineChart({
  data,
  height = 220,
  color = '#65B82E',
  fill = true,
  valueFmt = (v: number) => String(v),
}: {
  data: Array<{ label: string; value: number }>;
  height?: number;
  color?: string;
  fill?: boolean;
  valueFmt?: (v: number) => string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const width = 720;
  const pad = { top: 16, bottom: 26, start: 8, end: 8 };

  const { path, area, points, maxV, ticks } = useMemo(() => {
    const maxV = niceMax(Math.max(...data.map((d) => d.value), 1));
    const innerW = width - pad.start - pad.end;
    const innerH = height - pad.top - pad.bottom;
    const points = data.map((d, i) => ({
      x: pad.start + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW),
      y: pad.top + innerH - (d.value / maxV) * innerH,
      ...d,
      i,
    }));
    // smooth catmull-rom-ish path
    let path = '';
    points.forEach((p, i) => {
      if (i === 0) path += `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      else {
        const prev = points[i - 1];
        const cx = (prev.x + p.x) / 2;
        path += ` C ${cx.toFixed(1)} ${prev.y.toFixed(1)}, ${cx.toFixed(1)} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      }
    });
    const area = `${path} L ${points[points.length - 1]?.x ?? 0} ${height - pad.bottom} L ${points[0]?.x ?? 0} ${height - pad.bottom} Z`;
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      y: pad.top + innerH - t * innerH,
      v: maxV * t,
    }));
    return { path, area, points, maxV, ticks };
  }, [data, height]);

  const step = Math.max(1, Math.ceil(data.length / 7));

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }} preserveAspectRatio="none">
        <defs>
          <linearGradient id={`lg-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* gridlines + y labels */}
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={pad.start} x2={width - pad.end} y1={t.y} y2={t.y} stroke="#e8eee6" strokeWidth="1" />
            <text x={width - pad.end} y={t.y - 4} textAnchor="end" fontSize="9" fill="#9aa89a">
              {valueFmt(Math.round(t.v))}
            </text>
          </g>
        ))}

        {fill && <path d={area} fill={`url(#lg-${color.replace('#', '')})`} />}
        <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" />

        {/* x labels */}
        {points.map((p, i) =>
          i % step === 0 ? (
            <text key={i} x={p.x} y={height - 8} textAnchor="middle" fontSize="9" fill="#9aa89a">
              {p.label}
            </text>
          ) : null
        )}

        {/* hover */}
        {hover !== null && points[hover] && (
          <g>
            <line x1={points[hover].x} x2={points[hover].x} y1={pad.top} y2={height - pad.bottom} stroke={color} strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
            <circle cx={points[hover].x} cy={points[hover].y} r="5" fill="white" stroke={color} strokeWidth="2.5" />
          </g>
        )}
        {points.map((p, i) => (
          <rect
            key={`h${i}`}
            x={p.x - width / (data.length * 2 || 1)}
            y={0}
            width={width / (data.length || 1)}
            height={height}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          />
        ))}
      </svg>
      {hover !== null && points[hover] && (
        <div
          className="pointer-events-none absolute -top-1 z-10 rounded-lg bg-ccit-deep px-2.5 py-1.5 text-[11px] font-extrabold text-white shadow-card"
          style={{
            left: `${(points[hover].x / width) * 100}%`,
            transform: 'translateX(-50%)',
          }}
        >
          {points[hover].label} · {valueFmt(points[hover].value)}
        </div>
      )}
    </div>
  );
}

export function BarChart({
  data,
  height = 220,
  color = '#174A2E',
  accent = '#65B82E',
  valueFmt = (v: number) => String(v),
}: {
  data: Array<{ label: string; value: number }>;
  height?: number;
  color?: string;
  accent?: string;
  valueFmt?: (v: number) => string;
}) {
  const width = 720;
  const pad = { top: 16, bottom: 26, start: 8, end: 8 };
  const maxV = niceMax(Math.max(...data.map((d) => d.value), 1));
  const innerW = width - pad.start - pad.end;
  const innerH = height - pad.top - pad.bottom;
  const bw = Math.min(38, (innerW / Math.max(data.length, 1)) * 0.65);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }} preserveAspectRatio="none">
      {[0, 0.5, 1].map((t) => (
        <line
          key={t}
          x1={pad.start}
          x2={width - pad.end}
          y1={pad.top + innerH - t * innerH}
          y2={pad.top + innerH - t * innerH}
          stroke="#e8eee6"
        />
      ))}
      {data.map((d, i) => {
        const x = pad.start + (i + 0.5) * (innerW / data.length) - bw / 2;
        const h = (d.value / maxV) * innerH;
        const isMax = d.value === Math.max(...data.map((x2) => x2.value));
        return (
          <g key={i}>
            <rect
              x={x}
              y={pad.top + innerH - h}
              width={bw}
              height={Math.max(h, 1)}
              rx={5}
              fill={isMax ? accent : color}
              opacity={isMax ? 1 : 0.75}
            >
              <title>{`${d.label}: ${valueFmt(d.value)}`}</title>
            </rect>
            {data.length <= 14 && (
              <text x={x + bw / 2} y={height - 8} textAnchor="middle" fontSize="9" fill="#9aa89a">
                {d.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

const PALETTE = ['#65B82E', '#174A2E', '#8BD45A', '#202820', '#F2B33D', '#3D9E6F', '#A5D6A7', '#555'];

export function DonutChart({
  data,
  size = 190,
  centerLabel,
  centerValue,
}: {
  data: Array<{ label: string; value: number }>;
  size?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = 70;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
          <circle cx="90" cy="90" r={r} fill="none" stroke="#eef3ec" strokeWidth="22" />
          {data.map((d, i) => {
            const len = (d.value / total) * c;
            const el = (
              <circle
                key={i}
                cx="90"
                cy="90"
                r={r}
                fill="none"
                stroke={PALETTE[i % PALETTE.length]}
                strokeWidth="22"
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              >
                <title>{`${d.label}: ${d.value}`}</title>
              </circle>
            );
            offset += len;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-ccit-deep">{centerValue ?? total}</span>
          <span className="text-[10px] font-bold text-black/45">{centerLabel}</span>
        </div>
      </div>
      <ul className="flex flex-col gap-2">
        {data.map((d, i) => (
          <li key={i} className="flex items-center gap-2.5 text-xs">
            <span className="h-3 w-3 shrink-0 rounded" style={{ background: PALETTE[i % PALETTE.length] }} />
            <span className="font-bold text-black/60">{d.label}</span>
            <span className="font-extrabold text-ccit-deep">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Sparkbars({
  data,
  height = 46,
  color = '#65B82E',
}: {
  data: Array<{ label: string; value: number }>;
  height?: number;
  color?: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex items-end gap-[3px]" style={{ height }}>
      {data.map((d, i) => (
        <span
          key={i}
          title={`${d.label}: ${d.value}`}
          className="flex-1 rounded-t transition-all"
          style={{
            height: `${Math.max((d.value / max) * 100, 6)}%`,
            background: color,
            opacity: 0.35 + (d.value / max) * 0.65,
          }}
        />
      ))}
    </div>
  );
}
