"use client";

import Link from "next/link";
import { RequireRole } from "@/components/require-role";
import { ButtonLink, ErrorNote, Loading, PageTitle, StatusPill } from "@/components/ui";
import { difficultyLabel, formatDate } from "@/lib/format";
import type { AssessmentSummary } from "@/lib/types";
import { useData } from "@/lib/use-data";

function List() {
  const { data, error } = useData<AssessmentSummary[]>("/assessments");
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;
  if (data.length === 0)
    return (
      <div className="rounded-lg border border-dashed border-line px-6 py-16 text-center">
        <h2 className="text-xl font-bold">No tests yet</h2>
        <p className="mx-auto mt-2 max-w-md text-muted">
          Start with the role and the skills you want to check. You can review every question
          before anyone sees it.
        </p>
        <ButtonLink href="/recruiter/new" className="mt-6">
          Create a test
        </ButtonLink>
      </div>
    );

  return (
    <ul className="divide-y divide-line rounded-lg border border-line bg-sheet">
      {data.map((a) => (
        <li key={a.id}>
          <Link
            href={`/recruiter/a/${a.id}`}
            className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-paper/60"
          >
            <div>
              <p className="font-semibold">{a.title}</p>
              <p className="text-sm text-muted">
                {a.job_role}, {difficultyLabel[a.difficulty].toLowerCase()}. Created{" "}
                {formatDate(a.created_at)}
              </p>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <span className="text-muted tabular-nums">
                {a.question_count} questions, {a.attempt_count} completed
              </span>
              <StatusPill status={a.status} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function RecruiterHome() {
  return (
    <RequireRole role="recruiter">
      {() => (
        <>
          <PageTitle title="Your tests">
            <ButtonLink href="/recruiter/new">Create a test</ButtonLink>
          </PageTitle>
          <List />
        </>
      )}
    </RequireRole>
  );
}
