import type { TopicScore } from "@/lib/types";

/** The score written on the paper and circled in pen, like a marked test. */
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
  return (
    <div
      className={`relative inline-grid place-items-center ${big ? "h-40 w-48" : "h-14 w-20"}`}
      aria-label={`Score ${score} percent${passed === null ? "" : passed ? ", passed" : ", below the pass mark"}`}
    >
      <svg viewBox="0 0 200 160" className="absolute inset-0 h-full w-full" aria-hidden>
        <path
          d="M40 92 C 30 40, 120 14, 166 48 C 196 72, 176 134, 104 140 C 44 146, 18 112, 34 76 C 44 56, 70 40, 92 36"
          fill="none"
          stroke={colour}
          strokeWidth={big ? 4 : 7}
          strokeLinecap="round"
          style={
            big
              ? ({
                  strokeDasharray: 520,
                  ["--len" as string]: 520,
                  animation: "draw 900ms ease-out 150ms both",
                } as React.CSSProperties)
              : undefined
          }
        />
      </svg>
      <span
        className={`relative font-display font-bold tabular-nums ${big ? "text-6xl" : "text-base"}`}
        style={{ color: colour }}
      >
        {score}
        <span className={big ? "text-3xl" : "text-[0.65rem]"}>%</span>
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
            <div className="mt-1 h-2 rounded-full bg-line/60">
              <div
                className={`h-2 rounded-full ${pct >= 50 ? "bg-pass" : "bg-fail"}`}
                style={{ width: `${Math.max(pct, 2)}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
