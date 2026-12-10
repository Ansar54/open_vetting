"use client";

import { stageLabel, stageOrder } from "@/lib/format";
import type { Signals, Stage } from "@/lib/types";

const stageStyle: Record<Stage, string> = {
  in_progress: "border-line text-muted",
  to_review: "border-pencil/30 bg-pencil/5 text-pencil",
  shortlisted: "border-ink/25 bg-marker/50 text-ink",
  interviewing: "border-ink/25 bg-marker/50 text-ink",
  hired: "border-pass/30 bg-pass/10 text-pass",
  rejected: "border-line bg-paper text-muted",
};

export function StageBadge({ stage }: { stage: Stage }) {
  return (
    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${stageStyle[stage]}`}>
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
      className="rounded-md border border-line bg-sheet px-2 py-1 text-sm font-semibold focus:border-pencil focus:outline-none"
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
