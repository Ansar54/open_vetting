"use client";

import { Md } from "@/components/inline-code";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { SignalFlag, StageSelect } from "@/components/pipeline";
import { ResultSummary } from "@/components/result-view";
import { Button, ErrorNote, Loading, Sheet, Textarea } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { duration, formatDate, relative } from "@/lib/format";
import type { CandidateDetail, Note, Stage } from "@/lib/types";
import { useData } from "@/lib/use-data";

function Notes({ attemptId, notes, onAdd }: { attemptId: string; notes: Note[]; onAdd: (n: Note) => void }) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setError("");
    try {
      onAdd(await api<Note>(`/candidates/${attemptId}/notes`, { method: "POST", json: { body } }));
      setBody("");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Sheet className="!p-5">
      <h2 className="mb-3 text-lg font-semibold">Team notes</h2>
      {notes.length === 0 && <p className="mb-3 text-sm text-muted">No notes yet. Only your team can see them.</p>}
      <ol className="mb-4 space-y-3">
        {notes.map((n) => (
          <li key={n.id} className="border-l-2 border-line pl-3">
            <p className="text-sm">
              <span className="font-semibold">{n.author}</span>{" "}
              <span className="text-muted">{relative(n.created_at)}</span>
            </p>
            <p className="whitespace-pre-wrap text-sm">{n.body}</p>
          </li>
        ))}
      </ol>
      <form onSubmit={add} className="space-y-2">
        <Textarea
          rows={2}
          aria-label="Add a note"
          placeholder="Add a note for your team"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <ErrorNote>{error}</ErrorNote>
        <Button type="submit" variant="secondary" disabled={busy || !body.trim()}>
          {busy ? "Adding…" : "Add note"}
        </Button>
      </form>
    </Sheet>
  );
}

export default function CandidatePage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const { data: r, setData, error } = useData<CandidateDetail>(`/candidates/${attemptId}`);
  const [stageError, setStageError] = useState("");

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!r) return <Loading />;

  async function move(next: Stage) {
    if (!r) return;
    setStageError("");
    const prev = r.stage;
    setData({ ...r, stage: next });
    try {
      await api(`/candidates/${attemptId}`, { method: "PATCH", json: { stage: next } });
    } catch (e) {
      setData({ ...r, stage: prev });
      setStageError(errorText(e));
    }
  }

  const s = r.signals;
  return (
    <>
      <Link href="/recruiter/candidates" className="text-sm font-semibold text-pencil hover:underline">
        Candidates
      </Link>
      <div className="mt-3 mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">{r.candidate.full_name}</h1>
          <p className="text-muted">
            {r.candidate.email}.{" "}
            <Link href={`/recruiter/a/${r.assessment_id}`} className="hover:underline">
              {r.assessment_title}
            </Link>
            {r.submitted_at ? `, finished ${formatDate(r.submitted_at)}` : ", not finished yet"}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold">
          Stage
          <StageSelect value={r.stage} onChange={move} />
        </label>
      </div>
      <ErrorNote>{stageError}</ErrorNote>

      {r.submitted_at ? (
        <ResultSummary r={r} audience="recruiter" />
      ) : (
        <Sheet>This candidate started the test but hasn&apos;t submitted it.</Sheet>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <Sheet className="!p-5">
          <h2 className="mb-3 text-lg font-semibold">Test activity</h2>
          <dl className="grid grid-cols-3 gap-3 text-center">
            <div>
              <dt className="text-xs text-muted">Time spent</dt>
              <dd className="font-display text-xl font-semibold tabular-nums">{duration(s.total_time_ms)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Left the tab</dt>
              <dd className="font-display text-xl font-semibold tabular-nums">{s.focus_lost_count}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Pastes</dt>
              <dd className="font-display text-xl font-semibold tabular-nums">{s.paste_count}</dd>
            </div>
          </dl>
          <div className="mt-3">
            <SignalFlag signals={s} />
          </div>
          <p className="mt-3 text-xs text-muted">
            Reported by the candidate&apos;s browser. Use it to guide an interview question, not
            as proof. It never changes the score.
          </p>
        </Sheet>
        <Notes
          attemptId={attemptId}
          notes={r.notes}
          onAdd={(n) => setData({ ...r, notes: [...r.notes, n] })}
        />
      </div>

      {r.submitted_at && (
        <>
          <h2 className="mt-10 mb-4 text-xl font-semibold">Answers</h2>
          <ol className="space-y-4">
            {r.review.map((q, n) => (
              <li key={q.question_id}>
                <Sheet className="!p-5">
                  <div className="flex items-start justify-between gap-4">
                    <p className="font-semibold">
                      <span className="mr-2 text-muted tabular-nums">{n + 1}.</span>
                      <Md text={q.prompt} />
                    </p>
                    {r.time_spent_ms[q.question_id] ? (
                      <span className="shrink-0 text-xs text-muted tabular-nums">
                        {duration(r.time_spent_ms[q.question_id])}
                      </span>
                    ) : null}
                  </div>
                  <ul className="mt-3 space-y-1.5 text-sm">
                    {q.options.map((o, i) => {
                      const picked = i === q.selected_index;
                      const correct = i === q.correct_index;
                      return (
                        <li
                          key={i}
                          className={`flex justify-between gap-3 rounded-lg border px-3 py-1.5 ${
                            correct
                              ? "border-pass/30 bg-pass/5 text-pass"
                              : picked
                                ? "border-fail/30 bg-fail/5 text-fail"
                                : "border-transparent"
                          }`}
                        >
                          <span><Md text={o} /></span>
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
                  {q.selected_index === null && <p className="mt-2 text-sm font-semibold text-fail">Not answered</p>}
                  {q.explanation && <p className="mt-2 text-sm text-muted"><Md text={q.explanation} /></p>}
                </Sheet>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}
