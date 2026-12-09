"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { emptyQuestion, QuestionEditor } from "@/components/question-editor";
import { RequireRole } from "@/components/require-role";
import { ScoreMark } from "@/components/score-mark";
import { Button, ErrorNote, Loading, Sheet, StatusPill } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { difficultyLabel, formatDate } from "@/lib/format";
import type { AssessmentDetail, QuestionDraft, Result } from "@/lib/types";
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
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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

      {a.questions.length === 0 && editing !== "new" && (
        <p className="rounded-lg border border-dashed border-line px-6 py-10 text-center text-muted">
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
                      {q.prompt}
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
                        className={`rounded-md px-3 py-1.5 ${
                          i === q.correct_index
                            ? "border border-pass/30 bg-pass/5 font-semibold text-pass"
                            : "border border-transparent"
                        }`}
                      >
                        {o}
                        {i === q.correct_index && <span className="sr-only"> (correct answer)</span>}
                      </li>
                    ))}
                  </ul>
                  {q.explanation && <p className="mt-3 text-sm text-muted">{q.explanation}</p>}
                  <div className="mt-3 flex gap-1">
                    <Button variant="ghost" className="px-2" onClick={() => setEditing(q.id)}>
                      Edit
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

function Results({ a }: { a: AssessmentDetail }) {
  const { data, error } = useData<Result[]>(`/assessments/${a.id}/results`);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;
  if (!data.length)
    return (
      <p className="rounded-lg border border-dashed border-line px-6 py-10 text-center text-muted">
        {a.status === "published"
          ? "No one has finished this test yet. Share the candidate link to get started."
          : "Publish the test, then share the candidate link."}
      </p>
    );
  return (
    <ul className="divide-y divide-line rounded-lg border border-line bg-sheet">
      {data.map((r) => (
        <li key={r.attempt_id}>
          <Link
            href={`/recruiter/a/${a.id}/results/${r.attempt_id}`}
            className="flex items-center gap-4 px-5 py-3 hover:bg-paper/60"
          >
            <ScoreMark score={r.score ?? 0} passed={r.passed} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{r.candidate.full_name}</p>
              <p className="truncate text-sm text-muted">{r.candidate.email}</p>
            </div>
            <div className="text-right text-sm">
              <p className={r.passed ? "font-semibold text-pass" : "font-semibold text-fail"}>
                {r.passed ? "Passed" : "Below pass mark"}
              </p>
              <p className="text-muted">{r.submitted_at && formatDate(r.submitted_at)}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Editor({ id }: { id: string }) {
  const router = useRouter();
  const { data: a, setData: setA, error } = useData<AssessmentDetail>(`/assessments/${id}`);
  const [tab, setTab] = useState<"questions" | "results">("questions");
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
    router.push("/recruiter");
  }

  return (
    <>
      <Link href="/recruiter" className="text-sm font-semibold text-pencil hover:underline">
        All tests
      </Link>
      <div className="mt-3 mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold">{a.title}</h1>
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
            ["results", `Results (${a.attempt_count})`],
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

      {tab === "questions" ? <Questions a={a} setA={setA} /> : <Results a={a} />}
    </>
  );
}

export default function AssessmentPage() {
  const { id } = useParams<{ id: string }>();
  return <RequireRole role="recruiter">{() => <Editor id={id} />}</RequireRole>;
}
