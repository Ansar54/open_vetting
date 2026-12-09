"use client";

import Link from "next/link";
import { RequireRole } from "@/components/require-role";
import { ScoreMark } from "@/components/score-mark";
import { ErrorNote, Loading, PageTitle } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { CandidateAttempt } from "@/lib/types";
import { useData } from "@/lib/use-data";

function List() {
  const { data, error } = useData<CandidateAttempt[]>("/me/attempts");
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;
  if (!data.length)
    return (
      <div className="rounded-lg border border-dashed border-line px-6 py-16 text-center">
        <h2 className="text-xl font-bold">No tests yet</h2>
        <p className="mx-auto mt-2 max-w-md text-muted">
          When a recruiter sends you a test link, open it to start. Your results will appear here.
        </p>
      </div>
    );
  return (
    <ul className="divide-y divide-line rounded-lg border border-line bg-sheet">
      {data.map((t) => (
        <li key={t.attempt_id}>
          <Link
            href={t.submitted_at ? `/candidate/results/${t.attempt_id}` : `/take/${t.invite_code}`}
            className="flex items-center gap-4 px-5 py-3 hover:bg-paper/60"
          >
            {t.score !== null ? (
              <ScoreMark score={t.score} passed={t.passed} size="sm" />
            ) : (
              <span className="grid h-14 w-20 place-items-center text-xs font-semibold text-pencil">
                In progress
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{t.assessment_title}</p>
              <p className="text-sm text-muted">
                {t.job_role}.{" "}
                {t.submitted_at
                  ? `Finished ${formatDate(t.submitted_at)}`
                  : `Started ${formatDate(t.started_at)}. Continue the test.`}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function CandidateHome() {
  return (
    <RequireRole role="candidate">
      {() => (
        <>
          <PageTitle title="Your tests" />
          <List />
        </>
      )}
    </RequireRole>
  );
}
