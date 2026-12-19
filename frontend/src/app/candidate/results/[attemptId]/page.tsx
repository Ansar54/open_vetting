"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { RequireRole } from "@/components/require-role";
import { ResultSummary } from "@/components/result-view";
import { ErrorNote, Loading } from "@/components/ui";
import type { Result } from "@/lib/types";
import { useData } from "@/lib/use-data";

function View({ attemptId }: { attemptId: string }) {
  const { data: r, error } = useData<Result>(`/attempts/${attemptId}`);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!r) return <Loading />;
  return (
    <>
      <Link href="/candidate" className="text-sm font-semibold text-pencil hover:underline">
        Your tests
      </Link>
      <h1 className="mt-3 mb-2 text-3xl font-semibold">{r.assessment_title}</h1>
      <p className="mb-6 text-muted">Your answers are submitted and the recruiter can see this result.</p>
      <ResultSummary r={r} audience="candidate" />
    </>
  );
}

export default function CandidateResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  return <RequireRole role="candidate">{() => <View attemptId={attemptId} />}</RequireRole>;
}
