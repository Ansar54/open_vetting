"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { RequireRole } from "@/components/require-role";
import { ResultSummary } from "@/components/result-view";
import { ErrorNote, Loading, Sheet } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { ResultDetail } from "@/lib/types";
import { useData } from "@/lib/use-data";

function Detail({ id, attemptId }: { id: string; attemptId: string }) {
  const { data: r, error } = useData<ResultDetail>(`/assessments/${id}/results/${attemptId}`);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!r) return <Loading />;
  return (
    <>
      <Link href={`/recruiter/a/${id}`} className="text-sm font-semibold text-pencil hover:underline">
        {r.assessment_title}
      </Link>
      <h1 className="mt-3 text-3xl font-bold">{r.candidate.full_name}</h1>
      <p className="mb-6 text-muted">
        {r.candidate.email}
        {r.submitted_at && `, finished ${formatDate(r.submitted_at)}`}
      </p>
      <ResultSummary r={r} audience="recruiter" />

      <h2 className="mt-10 mb-4 text-xl font-bold">Answers</h2>
      <ol className="space-y-4">
        {r.review.map((q, n) => (
          <li key={q.question_id}>
            <Sheet className="!p-5">
              <p className="font-semibold">
                <span className="mr-2 text-muted tabular-nums">{n + 1}.</span>
                {q.prompt}
              </p>
              <ul className="mt-3 space-y-1.5 text-sm">
                {q.options.map((o, i) => {
                  const picked = i === q.selected_index;
                  const correct = i === q.correct_index;
                  return (
                    <li
                      key={i}
                      className={`flex justify-between gap-3 rounded-md border px-3 py-1.5 ${
                        correct
                          ? "border-pass/30 bg-pass/5 text-pass"
                          : picked
                            ? "border-fail/30 bg-fail/5 text-fail"
                            : "border-transparent"
                      }`}
                    >
                      <span>{o}</span>
                      <span className="shrink-0 font-semibold">
                        {correct && picked
                          ? "Their answer, correct"
                          : correct
                            ? "Correct answer"
                            : picked
                              ? "Their answer"
                              : ""}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {q.selected_index === null && (
                <p className="mt-2 text-sm font-semibold text-fail">Not answered</p>
              )}
              {q.explanation && <p className="mt-2 text-sm text-muted">{q.explanation}</p>}
            </Sheet>
          </li>
        ))}
      </ol>
    </>
  );
}

export default function ResultPage() {
  const { id, attemptId } = useParams<{ id: string; attemptId: string }>();
  return <RequireRole role="recruiter">{() => <Detail id={id} attemptId={attemptId} />}</RequireRole>;
}
