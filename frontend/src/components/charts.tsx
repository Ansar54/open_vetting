"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Single-series column chart (histograms, counts over time).
 * Thin columns with a 2px gap, rounded data-ends on the baseline, a recessive
 * grid, a hover tooltip per column and a screen-reader table.
 */
export function ColumnChart({
  data,
  title,
  height = 180,
  labelEvery = 1,
  unit = "",
}: {
  data: { label: string; value: number; tip?: string }[];
  title: string;
  height?: number;
  labelEvery?: number;
  unit?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  // Draw at the real pixel width so axis text stays at its true size.
  const box = useRef<HTMLElement>(null);
  const [W, setW] = useState(600);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = height;
  const pad = { top: 10, right: 4, bottom: 24, left: 28 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const max = Math.max(1, ...data.map((d) => d.value));
  const nice = niceMax(max);
  const ticks = [0, nice / 2, nice];
  const step = innerW / data.length;
  const gap = 2;
  const barW = Math.max(2, step - gap);
  const y = (v: number) => pad.top + innerH - (v / nice) * innerH;

  return (
    <figure ref={box} className="relative">
      <figcaption className="sr-only">{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={title}>
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={pad.left}
              x2={W - pad.right}
              y1={y(t)}
              y2={y(t)}
              stroke="var(--color-line)"
              strokeWidth={1}
              strokeDasharray={t === 0 ? undefined : "3 4"}
            />
            <text
              x={pad.left - 6}
              y={y(t) + 4}
              textAnchor="end"
              className="fill-muted text-[11px] tabular-nums"
            >
              {Number.isInteger(t) ? t : t.toFixed(1)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = pad.left + i * step + gap / 2;
          const top = y(d.value);
          const h = pad.top + innerH - top;
          return (
            <g key={d.label}>
              {d.value > 0 && (
                <path
                  d={roundedTop(x, top, barW, h, Math.min(4, barW / 2, h))}
                  fill="var(--color-pencil)"
                  opacity={hover === null || hover === i ? 1 : 0.45}
                />
              )}
              {i % labelEvery === 0 && (
                <text
                  x={x + barW / 2}
                  y={H - 6}
                  textAnchor="middle"
                  className="fill-muted text-[11px]"
                >
                  {d.label}
                </text>
              )}
              <rect
                x={pad.left + i * step}
                y={pad.top}
                width={step}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              />
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-xs text-white shadow-lg"
          style={{
            left: `${((pad.left + hover * step + step / 2) / W) * 100}%`,
            top: 0,
          }}
        >
          <p className="text-white/70">{data[hover].tip ?? data[hover].label}</p>
          <p className="font-semibold tabular-nums">
            {data[hover].value}
            {unit}
          </p>
        </div>
      )}
      <table className="sr-only">
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th>{d.tip ?? d.label}</th>
              <td>{d.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function roundedTop(x: number, y: number, w: number, h: number, r: number) {
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

function niceMax(v: number) {
  if (v <= 4) return 4;
  const mag = 10 ** Math.floor(Math.log10(v));
  const n = v / mag;
  const nice = n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return nice * mag;
}

/** Labelled horizontal bars; value is printed so color never carries meaning alone. */
export function BarList({
  items,
  max,
  format = (v) => String(v),
  tone,
}: {
  items: { label: string; value: number; detail?: string }[];
  max?: number;
  format?: (v: number) => string;
  tone?: (v: number) => "pencil" | "pass" | "fail";
}) {
  const top = max ?? Math.max(1, ...items.map((i) => i.value));
  const colours = { pencil: "bg-pencil", pass: "bg-pass", fail: "bg-fail" };
  return (
    <ul className="space-y-3">
      {items.map((it) => (
        <li key={it.label}>
          <div className="flex justify-between gap-3 text-sm">
            <span className="truncate font-medium">{it.label}</span>
            <span className="shrink-0 tabular-nums text-muted">
              {format(it.value)}
              {it.detail && <span className="ml-1 text-xs">({it.detail})</span>}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-slate-100">
            <div
              className={`h-1.5 rounded-full ${colours[tone ? tone(it.value) : "pencil"]}`}
              style={{ width: `${Math.max((it.value / top) * 100, it.value > 0 ? 1.5 : 0)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function StatTile({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: string;
  detail?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-line bg-sheet p-5 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted">{label}</p>
        {icon && <span className="grid h-8 w-8 place-items-center rounded-lg bg-pencil/10 text-pencil">{icon}</span>}
      </div>
      <p className="mt-3 text-[1.75rem] leading-none font-semibold tracking-tight tabular-nums">{value}</p>
      {detail && <p className="mt-2 text-xs text-muted">{detail}</p>}
    </div>
  );
}
