import type { TopicScore } from "@/lib/types";

/** Circular score gauge, green at or above the pass mark and red below it. */
export function ScoreMark({
  score,
  passed,
  size = "lg",
}: {
  score: number;
  passed: boolean | null;
  size?: "lg" | "sm";
}) {
  const colour = passed === false ? "var(--color-fail)" : "var(--color-pass)";
  const big = size === "lg";
  const r = 42;
  const len = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, score));
  return (
    <div
      className={`relative inline-grid shrink-0 place-items-center ${big ? "h-36 w-36" : "h-11 w-11"}`}
      aria-label={`Score ${score} percent${passed === null ? "" : passed ? ", passed" : ", below the pass mark"}`}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-line)" strokeWidth={big ? 7 : 9} />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={colour}
          strokeWidth={big ? 7 : 9}
          strokeLinecap="round"
          strokeDasharray={len}
          strokeDashoffset={len * (1 - clamped / 100)}
          style={
            big
              ? ({ ["--len" as string]: len, animation: "ring 900ms ease-out 150ms both" } as React.CSSProperties)
              : undefined
          }
        />
      </svg>
      <span className={`relative text-center font-semibold tabular-nums ${big ? "text-4xl" : "text-[0.7rem]"}`}>
        {score}
        <span className={big ? "text-xl text-muted" : "text-[0.55rem] text-muted"}>%</span>
      </span>
    </div>
  );
}

export function TopicBars({ topics }: { topics: TopicScore[] }) {
  return (
    <ul className="space-y-3">
      {topics.map((t) => {
        const pct = t.total ? Math.round((100 * t.correct) / t.total) : 0;
        return (
          <li key={t.topic}>
            <div className="flex justify-between text-sm">
              <span className="font-semibold">{t.topic}</span>
              <span className="tabular-nums text-muted">
                {t.correct} of {t.total}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-slate-100">
              <div
                className={`h-1.5 rounded-full ${pct >= 50 ? "bg-pass" : "bg-fail"}`}
                style={{ width: `${Math.max(pct, 2)}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
