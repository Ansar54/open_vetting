"use client";

import { stageLabel, stageOrder } from "@/lib/format";
import type { Signals, Stage } from "@/lib/types";

const stageStyle: Record<Stage, string> = {
  in_progress: "bg-slate-50 text-slate-600 ring-slate-500/15",
  to_review: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  shortlisted: "bg-sky-50 text-sky-700 ring-sky-600/20",
  interviewing: "bg-amber-50 text-amber-800 ring-amber-600/20",
  hired: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  rejected: "bg-slate-100 text-slate-500 ring-slate-500/15",
};

export function StageBadge({ stage }: { stage: Stage }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${stageStyle[stage]}`}>
      {stageLabel[stage]}
    </span>
  );
}

export function StageSelect({
  value,
  onChange,
  disabled,
  label = "Stage",
}: {
  value: Stage;
  onChange: (s: Stage) => void;
  disabled?: boolean;
  label?: string;
}) {
  const options = value === "in_progress" ? (["in_progress"] as Stage[]) : stageOrder.filter((s) => s !== "in_progress");
  return (
    <select
      aria-label={label}
      value={value}
      disabled={disabled || value === "in_progress"}
      onChange={(e) => onChange(e.target.value as Stage)}
      onClick={(e) => e.stopPropagation()}
      className="rounded-lg border border-line bg-sheet px-2.5 py-1.5 text-sm font-medium shadow-[var(--shadow-card)] focus:border-pencil focus:outline-none focus:ring-4 focus:ring-pencil/10"
    >
      {options.map((s) => (
        <option key={s} value={s}>
          {stageLabel[s]}
        </option>
      ))}
    </select>
  );
}

export function SignalFlag({ signals }: { signals: Signals }) {
  if (!signals.flagged) return null;
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-semibold text-fail"
      title={`Left the tab ${signals.focus_lost_count} times, pasted ${signals.paste_count} times`}
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
        <path d="M8 1.5 15 14H1L8 1.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M8 6v3.5M8 11.6v.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      Check activity
    </span>
  );
}
