import type { Result } from "@/lib/types";
import { ScoreMark, TopicBars } from "./score-mark";
import { Sheet } from "./ui";

export function ResultSummary({ r, audience }: { r: Result; audience: "candidate" | "recruiter" }) {
  return (
    <Sheet className="grid gap-8 md:grid-cols-[auto_1fr]">
      <div className="flex flex-col items-center text-center">
        <ScoreMark score={r.score ?? 0} passed={r.passed} />
        <p className="mt-2 font-semibold tabular-nums">
          {r.correct_count} of {r.total} correct
        </p>
        <p className={`text-sm font-semibold ${r.passed ? "text-pass" : "text-fail"}`}>
          {r.passed ? "Passed" : "Below the pass mark"}
        </p>
      </div>
      <div className="space-y-6">
        {r.topics.length > 0 && (
          <div>
            <h2 className="mb-3 text-lg font-semibold">By skill</h2>
            <TopicBars topics={r.topics} />
          </div>
        )}
        {r.feedback && (
          <div>
            <h2 className="mb-1 text-lg font-semibold">
              {audience === "candidate" ? "Feedback for you" : "Feedback sent to the candidate"}
            </h2>
            <p className="max-w-prose text-muted">{r.feedback}</p>
          </div>
        )}
      </div>
    </Sheet>
  );
}
