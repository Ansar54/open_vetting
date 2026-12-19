"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SignalFlag, StageSelect } from "@/components/pipeline";
import { ScoreMark } from "@/components/score-mark";
import { Avatar, ErrorNote, Input, Loading, PageTitle, Select } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { relative, stageLabel, stageOrder } from "@/lib/format";
import type { AssessmentSummary, CandidateRow, Stage } from "@/lib/types";
import { useData } from "@/lib/use-data";

export default function CandidatesPage() {
  const [stage, setStage] = useState<Stage | "all">("all");
  const [test, setTest] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"recent" | "score">("recent");
  const [error, setError] = useState("");

  const { data: rows, setData, error: loadError } = useData<CandidateRow[]>(
    `/candidates?sort=${sort}${test ? `&assessment_id=${test}` : ""}`,
  );
  const { data: tests } = useData<AssessmentSummary[]>("/assessments");

  const counts = useMemo(() => {
    const c: Partial<Record<Stage, number>> = {};
    rows?.forEach((r) => (c[r.stage] = (c[r.stage] ?? 0) + 1));
    return c;
  }, [rows]);

  const visible = (rows ?? []).filter(
    (r) =>
      (stage === "all" || r.stage === stage) &&
      (!q ||
        r.candidate.full_name.toLowerCase().includes(q.toLowerCase()) ||
        r.candidate.email.toLowerCase().includes(q.toLowerCase())),
  );

  async function move(r: CandidateRow, next: Stage) {
    setError("");
    const before = rows;
    setData(rows?.map((x) => (x.attempt_id === r.attempt_id ? { ...x, stage: next } : x)));
    try {
      await api(`/candidates/${r.attempt_id}`, { method: "PATCH", json: { stage: next } });
    } catch (e) {
      setData(before);
      setError(errorText(e));
    }
  }

  return (
    <>
      <PageTitle title="Candidates" description="Everyone who has taken one of your tests, with their score and hiring stage." />

      <div role="tablist" aria-label="Pipeline stage" className="mb-4 flex flex-wrap gap-1.5">
        {(["all", ...stageOrder] as const).map((s) => (
          <button
            key={s}
            role="tab"
            aria-selected={stage === s}
            onClick={() => setStage(s)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              stage === s ? "bg-ink text-white shadow-sm" : "text-muted hover:bg-sheet hover:text-ink"
            }`}
          >
            {s === "all" ? "All" : stageLabel[s]}{" "}
            <span className="tabular-nums opacity-75">
              {s === "all" ? (rows?.length ?? "") : (counts[s] ?? 0)}
            </span>
          </button>
        ))}
      </div>

      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <Input
          type="search"
          placeholder="Search by name or email"
          aria-label="Search candidates"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Select aria-label="Filter by test" value={test} onChange={(e) => setTest(e.target.value)}>
          <option value="">All tests</option>
          {tests?.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </Select>
        <Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as "recent" | "score")}>
          <option value="recent">Most recent</option>
          <option value="score">Highest score</option>
        </Select>
      </div>

      <ErrorNote>{error || loadError}</ErrorNote>
      {!rows ? (
        <Loading />
      ) : visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-sheet px-6 py-12 text-center text-muted">
          {rows.length === 0
            ? "No candidates yet. Share a published test's link to start your pipeline."
            : "No candidates match these filters."}
        </p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-sheet shadow-[var(--shadow-card)]">
          {visible.map((r) => (
            <li key={r.attempt_id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 transition-colors hover:bg-paper/70">
              {r.score !== null ? (
                <ScoreMark score={r.score} passed={r.passed} size="sm" />
              ) : (
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-center text-[0.6rem] leading-tight font-medium text-muted">
                  Not finished
                </span>
              )}
              <Avatar name={r.candidate.full_name} />
              <Link href={`/recruiter/candidates/${r.attempt_id}`} className="min-w-0 flex-1 basis-48">
                <p className="font-medium hover:text-pencil">{r.candidate.full_name}</p>
                <p className="truncate text-sm text-muted">
                  {r.assessment_title}, {relative(r.submitted_at ?? r.started_at)}
                  {r.notes_count > 0 && `, ${r.notes_count} note${r.notes_count > 1 ? "s" : ""}`}
                </p>
                <SignalFlag signals={r.signals} />
              </Link>
              <StageSelect
                value={r.stage}
                onChange={(s) => move(r, s)}
                label={`Stage for ${r.candidate.full_name}`}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
