"use client";

import Link from "next/link";
import { ChevronRight, ClipboardList } from "lucide-react";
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
      <div className="rounded-xl border border-dashed border-slate-300 bg-sheet px-6 py-16 text-center">
        <h2 className="text-xl font-semibold">No tests yet</h2>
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
    <ul className="divide-y divide-line rounded-xl border border-line bg-sheet shadow-[var(--shadow-card)]">
      {data.map((a) => (
        <li key={a.id}>
          <Link
            href={`/recruiter/a/${a.id}`}
            className="group flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-paper/70"
          >
            <div className="flex min-w-0 items-center gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-pencil/10 text-pencil">
                <ClipboardList className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
              <p className="font-medium group-hover:text-pencil">{a.title}</p>
              <p className="text-sm text-muted">
                {a.job_role}, {difficultyLabel[a.difficulty].toLowerCase()}. Created by {a.created_by},{" "}
                {formatDate(a.created_at)}
              </p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <span className="text-muted tabular-nums">
                {a.question_count} questions, {a.attempt_count} completed
              </span>
              <StatusPill status={a.status} />
              <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function TestsPage() {
  return (
    <>
          <PageTitle title="Tests" description="Screening tests for your open roles. Draft, review, publish and share.">
            <ButtonLink href="/recruiter/new">Create a test</ButtonLink>
          </PageTitle>
          <List />
        </>
  );
}
