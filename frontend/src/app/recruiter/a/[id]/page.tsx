"use client";

import { Md } from "@/components/inline-code";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { emptyQuestion, QuestionEditor } from "@/components/question-editor";
import { BarList, ColumnChart, StatTile } from "@/components/charts";
import { SignalFlag, StageBadge } from "@/components/pipeline";
import { ScoreMark } from "@/components/score-mark";
import { Button, ErrorNote, Loading, Sheet, StatusPill } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { difficultyLabel, duration, relative } from "@/lib/format";
import type {
  AssessmentAnalytics,
  AssessmentDetail,
  CandidateRow,
  LibraryQuestion,
  QuestionDraft,
} from "@/lib/types";
import { useData } from "@/lib/use-data";

function InviteLink({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window === "undefined" ? `/take/${code}` : `${window.location.origin}/take/${code}`;
  return (
    <Sheet className="mb-6 flex flex-wrap items-center gap-3 !p-4">
      <span className="text-sm font-semibold">Candidate link</span>
      <code className="min-w-0 flex-1 truncate rounded bg-paper px-2 py-1 text-sm">{url}</code>
      <Button
        variant="secondary"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? "Copied" : "Copy link"}
      </Button>
    </Sheet>
  );
}

function Questions({
  a,
  setA,
}: {
  a: AssessmentDetail;
  setA: (a: AssessmentDetail) => void;
}) {
  const [editing, setEditing] = useState<string | "new" | "library" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<Set<string>>(new Set());

  async function saveToLibrary(qid: string) {
    try {
      await api(`/assessments/${a.id}/questions/${qid}/save-to-library`, { method: "POST" });
      setSaved(new Set(saved).add(qid));
    } catch (e) {
      setError(errorText(e));
    }
  }

  async function generate(replace: boolean) {
    if (replace && a.questions.length && !confirm("Replace all current questions with new ones?"))
      return;
    setBusy(true);
    setError("");
    try {
      setA(
        await api<AssessmentDetail>(`/assessments/${a.id}/generate`, {
          method: "POST",
          json: { count: replace ? Math.max(a.questions.length, 10) : 5, replace },
        }),
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    setA(await api<AssessmentDetail>(`/assessments/${a.id}`));
    setEditing(null);
  }

  async function save(q: QuestionDraft, id?: string) {
    await api(`/assessments/${a.id}/questions${id ? `/${id}` : ""}`, {
      method: id ? "PUT" : "POST",
      json: q,
    });
    await refresh();
  }

  async function remove(id: string) {
    if (!confirm("Delete this question?")) return;
    try {
      await api(`/assessments/${a.id}/questions/${id}`, { method: "DELETE" });
      await refresh();
    } catch (e) {
      setError(errorText(e));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={busy} onClick={() => generate(true)}>
          {busy ? "Writing questions…" : a.questions.length ? "Rewrite all questions" : "Write questions"}
        </Button>
        {a.questions.length > 0 && (
          <Button variant="secondary" disabled={busy} onClick={() => generate(false)}>
            Add 5 more
          </Button>
        )}
        <Button variant="ghost" onClick={() => setEditing("new")}>
          Write one yourself
        </Button>
        <Button variant="ghost" onClick={() => setEditing("library")}>
          Add from library
        </Button>
      </div>
      <ErrorNote>{error}</ErrorNote>

      {editing === "new" && (
        <Sheet>
          <QuestionEditor
            initial={emptyQuestion()}
            onSave={(q) => save(q)}
            onCancel={() => setEditing(null)}
          />
        </Sheet>
      )}

      {editing === "library" && (
        <LibraryPicker
          assessmentId={a.id}
          existing={a.questions.map((q) => q.prompt)}
          onDone={(next) => {
            if (next) setA(next);
            setEditing(null);
          }}
        />
      )}

      {a.questions.length === 0 && editing !== "new" && (
        <p className="rounded-xl border border-dashed border-slate-300 bg-sheet px-6 py-10 text-center text-muted">
          No questions yet. Write them with AI or add your own.
        </p>
      )}

      <ol className="space-y-4">
        {a.questions.map((q, n) => (
          <li key={q.id}>
            <Sheet className="!p-5">
              {editing === q.id ? (
                <QuestionEditor
                  initial={q}
                  onSave={(d) => save(d, q.id)}
                  onCancel={() => setEditing(null)}
                />
              ) : (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <p className="font-semibold">
                      <span className="mr-2 text-muted tabular-nums">{n + 1}.</span>
                      <Md text={q.prompt} />
                    </p>
                    {q.topic && (
                      <span className="shrink-0 rounded-full bg-paper px-2.5 py-0.5 text-xs text-muted">
                        {q.topic}
                      </span>
                    )}
                  </div>
                  <ul className="mt-3 space-y-1.5 text-sm">
                    {q.options.map((o, i) => (
                      <li
                        key={i}
                        className={`rounded-lg px-3 py-1.5 ${
                          i === q.correct_index
                            ? "border border-pass/30 bg-pass/5 font-semibold text-pass"
                            : "border border-transparent"
                        }`}
                      >
                        <Md text={o} />
                        {i === q.correct_index && <span className="sr-only"> (correct answer)</span>}
                      </li>
                    ))}
                  </ul>
                  {q.explanation && <p className="mt-3 text-sm text-muted"><Md text={q.explanation} /></p>}
                  <div className="mt-3 flex gap-1">
                    <Button variant="ghost" className="px-2" onClick={() => setEditing(q.id)}>
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      className="px-2"
                      disabled={saved.has(q.id)}
                      onClick={() => saveToLibrary(q.id)}
                    >
                      {saved.has(q.id) ? "Saved to library" : "Save to library"}
                    </Button>
                    <Button variant="ghost" className="px-2 !text-fail" onClick={() => remove(q.id)}>
                      Delete
                    </Button>
                  </div>
                </>
              )}
            </Sheet>
          </li>
        ))}
      </ol>
    </div>
  );
}

function LibraryPicker({
  assessmentId,
  existing,
  onDone,
}: {
  assessmentId: string;
  existing: string[];
  onDone: (a?: AssessmentDetail) => void;
}) {
  const { data, error } = useData<LibraryQuestion[]>("/library");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [addError, setAddError] = useState("");
  const available = data?.filter((d) => !existing.includes(d.prompt));

  async function add() {
    setBusy(true);
    try {
      onDone(
        await api<AssessmentDetail>(`/assessments/${assessmentId}/questions/from-library`, {
          method: "POST",
          json: { ids: [...picked] },
        }),
      );
    } catch (e) {
      setAddError(errorText(e));
      setBusy(false);
    }
  }

  return (
    <Sheet className="!p-5">
      <h3 className="mb-3 font-semibold">Add from your library</h3>
      <ErrorNote>{error || addError}</ErrorNote>
      {!available ? (
        <Loading />
      ) : available.length === 0 ? (
        <p className="text-sm text-muted">Nothing new to add. Save questions from any test to build the library.</p>
      ) : (
        <ul className="max-h-80 space-y-1 overflow-y-auto">
          {available.map((d) => (
            <li key={d.id}>
              <label className="flex cursor-pointer gap-3 rounded-lg px-2 py-2 hover:bg-paper">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-pencil"
                  checked={picked.has(d.id)}
                  onChange={(e) => {
                    const next = new Set(picked);
                    if (e.target.checked) next.add(d.id);
                    else next.delete(d.id);
                    setPicked(next);
                  }}
                />
                <span className="text-sm">
                  <span className="font-semibold"><Md text={d.prompt} /></span>
                  <span className="block text-muted">{d.topic || "General"}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex gap-2">
        <Button onClick={add} disabled={!picked.size || busy}>
          {busy ? "Adding…" : `Add ${picked.size || ""} question${picked.size === 1 ? "" : "s"}`}
        </Button>
        <Button variant="secondary" onClick={() => onDone()}>
          Cancel
        </Button>
      </div>
    </Sheet>
  );
}

function Analytics({ a }: { a: AssessmentDetail }) {
  const { data: s, error } = useData<AssessmentAnalytics>(`/assessments/${a.id}/analytics`);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!s) return <Loading />;
  if (!s.completed)
    return (
      <p className="rounded-xl border border-dashed border-slate-300 bg-sheet px-6 py-10 text-center text-muted">
        Analytics appear once candidates finish the test.
      </p>
    );
  const hardest = [...s.questions]
    .filter((q) => q.pct_correct !== null)
    .sort((x, y) => (x.pct_correct ?? 0) - (y.pct_correct ?? 0));
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Completed" value={`${s.completed}`} detail={`of ${s.started} who started`} />
        <StatTile label="Passed" value={`${s.passed}`} detail={`pass mark ${a.pass_threshold}%`} />
        <StatTile label="Average" value={s.avg_score === null ? "–" : `${Math.round(s.avg_score)}%`} />
        <StatTile label="Median" value={s.median_score === null ? "–" : `${Math.round(s.median_score)}%`} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Sheet className="!p-5">
          <h3 className="mb-3 font-semibold">Score distribution</h3>
          <ColumnChart
            title="Candidates per score band"
            data={s.score_histogram.map((b) => ({ label: b.label.split("–")[0], value: b.count, tip: `${b.label}%` }))}
          />
        </Sheet>
        <Sheet className="!p-5">
          <h3 className="mb-4 font-semibold">Accuracy by skill</h3>
          <BarList
            items={s.skills.map((k) => ({ label: k.topic, value: k.pct_correct }))}
            max={100}
            format={(v) => `${Math.round(v)}%`}
            tone={(v) => (v >= 50 ? "pass" : "fail")}
          />
        </Sheet>
      </div>
      <Sheet className="!p-0">
        <h3 className="px-5 pt-5 font-semibold">Questions, hardest first</h3>
        <p className="px-5 pb-3 text-sm text-muted">
          Bars show how answers split across options: green is the correct one. A question most
          strong candidates miss may be ambiguous, so check its wording.
        </p>
        <ul className="divide-y divide-line border-t border-line">
          {hardest.map((q) => {
            const total = q.option_counts.reduce((x, y) => x + y, 0) || 1;
            return (
              <li key={q.question_id} className="px-5 py-3">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-sm">
                    <span className="mr-1 text-muted tabular-nums">{q.position + 1}.</span>
                    <Md text={q.prompt} />
                  </p>
                  <span
                    className={`shrink-0 text-sm font-semibold tabular-nums ${(q.pct_correct ?? 0) >= 50 ? "text-pass" : "text-fail"}`}
                  >
                    {Math.round(q.pct_correct ?? 0)}% correct
                  </span>
                </div>
                <div className="mt-2 flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden>
                  {q.option_counts.map((c, i) =>
                    c ? (
                      <div
                        key={i}
                        className={i === q.correct_index ? "bg-pass" : "bg-ink/25"}
                        style={{ width: `${(c / total) * 100}%` }}
                        title={`Option ${String.fromCharCode(65 + i)}: ${c}`}
                      />
                    ) : null,
                  )}
                </div>
                <p className="mt-1 text-xs text-muted">
                  {q.answered} answered
                  {q.avg_time_ms ? `, ${duration(q.avg_time_ms)} on average` : ""}
                </p>
              </li>
            );
          })}
        </ul>
      </Sheet>
    </div>
  );
}

function Candidates({ a }: { a: AssessmentDetail }) {
  const { data, error } = useData<CandidateRow[]>(`/candidates?assessment_id=${a.id}&sort=score`);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;
  if (!data.length)
    return (
      <p className="rounded-xl border border-dashed border-slate-300 bg-sheet px-6 py-10 text-center text-muted">
        {a.status === "published"
          ? "No one has started this test yet. Share the candidate link to get started."
          : "Publish the test, then share the candidate link."}
      </p>
    );
  return (
    <ul className="divide-y divide-line rounded-xl border border-line bg-sheet shadow-[var(--shadow-card)]">
      {data.map((r) => (
        <li key={r.attempt_id}>
          <Link
            href={`/recruiter/candidates/${r.attempt_id}`}
            className="flex flex-wrap items-center gap-4 px-5 py-3 hover:bg-paper/60"
          >
            {r.score !== null ? (
              <ScoreMark score={r.score} passed={r.passed} size="sm" />
            ) : (
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-center text-[0.6rem] leading-tight font-medium text-muted">Not finished</span>
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{r.candidate.full_name}</p>
              <p className="truncate text-sm text-muted">
                {r.candidate.email}, {relative(r.submitted_at ?? r.started_at)}
              </p>
              <SignalFlag signals={r.signals} />
            </div>
            <StageBadge stage={r.stage} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Editor({ id }: { id: string }) {
  const router = useRouter();
  const { data: a, setData: setA, error } = useData<AssessmentDetail>(`/assessments/${id}`);
  const [tab, setTab] = useState<"questions" | "analytics" | "candidates">("questions");
  const [actionError, setActionError] = useState("");

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!a) return <Loading />;

  async function setStatus(status: AssessmentDetail["status"]) {
    setActionError("");
    try {
      setA(await api<AssessmentDetail>(`/assessments/${id}`, { method: "PATCH", json: { status } }));
    } catch (e) {
      setActionError(errorText(e));
    }
  }

  async function remove() {
    if (!confirm("Delete this test and all candidate results? This cannot be undone.")) return;
    await api(`/assessments/${id}`, { method: "DELETE" });
    router.push("/recruiter/tests");
  }

  return (
    <>
      <Link href="/recruiter/tests" className="text-sm font-semibold text-pencil hover:underline">
        All tests
      </Link>
      <div className="mt-3 mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold">{a.title}</h1>
            <StatusPill status={a.status} />
          </div>
          <p className="mt-1 text-muted">
            {a.job_role}, {difficultyLabel[a.difficulty].toLowerCase()}. Skills: {a.skills.join(", ")}.{" "}
            {a.time_limit_minutes ? `${a.time_limit_minutes} minute limit. ` : "No time limit. "}
            Pass mark {a.pass_threshold}%.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {a.status !== "published" ? (
            <Button onClick={() => setStatus("published")} disabled={!a.questions.length}>
              {a.status === "closed" ? "Reopen" : "Publish"}
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => setStatus("closed")}>
              Close to new candidates
            </Button>
          )}
          <Button variant="danger" onClick={remove}>
            Delete
          </Button>
        </div>
      </div>
      <ErrorNote>{actionError}</ErrorNote>

      {a.status === "published" && <InviteLink code={a.invite_code} />}

      <div role="tablist" className="mb-5 flex gap-6 border-b border-line">
        {(
          [
            ["questions", `Questions (${a.questions.length})`],
            ["analytics", "Analytics"],
            ["candidates", `Candidates (${a.attempt_count})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 pb-2 text-sm font-semibold ${
              tab === key ? "border-pencil text-ink" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "questions" && <Questions a={a} setA={setA} />}
      {tab === "analytics" && <Analytics a={a} />}
      {tab === "candidates" && <Candidates a={a} />}
    </>
  );
}

export default function AssessmentPage() {
  const { id } = useParams<{ id: string }>();
  return <Editor id={id} />;
}
