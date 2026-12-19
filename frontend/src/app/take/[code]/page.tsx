"use client";

import { Md } from "@/components/inline-code";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, ButtonLink, ErrorNote, Loading, Sheet } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { difficultyLabel } from "@/lib/format";
import { useSession } from "@/lib/session";
import type { AttemptStart, InvitePreview, Result } from "@/lib/types";
import { useData } from "@/lib/use-data";

function Countdown({ deadline, onExpire }: { deadline: string; onExpire: () => void }) {
  const [left, setLeft] = useState(() => new Date(deadline).getTime() - Date.now());
  const fired = useRef(false);
  useEffect(() => {
    const t = setInterval(() => {
      const ms = new Date(deadline).getTime() - Date.now();
      setLeft(ms);
      if (ms <= 0 && !fired.current) {
        fired.current = true;
        onExpire();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [deadline, onExpire]);
  const s = Math.max(0, Math.floor(left / 1000));
  const low = s < 60;
  return (
    <span
      className={`tabular-nums font-semibold ${low ? "text-fail" : "text-ink"}`}
      aria-live={low ? "polite" : "off"}
    >
      {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")} left
    </span>
  );
}

function Test({ attempt }: { attempt: AttemptStart }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, number | null>>(attempt.saved_answers);
  const [index, setIndex] = useState(() => {
    const first = attempt.questions.findIndex((q) => attempt.saved_answers[q.id] == null);
    return first === -1 ? 0 : first;
  });
  const [saveState, setSaveState] = useState<"" | "saving" | "saved" | "error">("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Mirrors `answers` for the timer-driven submit, which must not read stale state.
  const answersRef = useRef(attempt.saved_answers);

  // Integrity signals: tab switches, pastes, and time on each question. Batched and
  // flushed every 15s, on question change and before submit.
  const pending = useRef({ focus_lost: 0, paste: 0, time: {} as Record<string, number> });
  const shownAt = useRef<{ id: string; t: number } | null>(null);
  const indexRef = useRef(index);

  const flushSignals = useCallback(async () => {
    const cur = shownAt.current;
    if (cur) {
      const now = Date.now();
      pending.current.time[cur.id] = (pending.current.time[cur.id] ?? 0) + (now - cur.t);
      shownAt.current = { id: cur.id, t: now };
    }
    const p = pending.current;
    if (!p.focus_lost && !p.paste && !Object.keys(p.time).length) return;
    pending.current = { focus_lost: 0, paste: 0, time: {} };
    await api(`/attempts/${attempt.attempt_id}/signals`, {
      method: "POST",
      json: { focus_lost: p.focus_lost, paste: p.paste, time_spent_ms: p.time },
    }).catch(() => undefined);
  }, [attempt.attempt_id]);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        pending.current.focus_lost += 1;
        void flushSignals();
        shownAt.current = null;
      } else {
        const id = attempt.questions[indexRef.current]?.id;
        if (id) shownAt.current = { id, t: Date.now() };
      }
    };
    const onPaste = () => (pending.current.paste += 1);
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("paste", onPaste);
    const timer = setInterval(() => void flushSignals(), 15_000);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("paste", onPaste);
      clearInterval(timer);
    };
  }, [attempt.questions, flushSignals]);

  useEffect(() => {
    indexRef.current = index;
    const cur = shownAt.current;
    const now = Date.now();
    if (cur) pending.current.time[cur.id] = (pending.current.time[cur.id] ?? 0) + (now - cur.t);
    shownAt.current = { id: attempt.questions[index].id, t: now };
  }, [index, attempt.questions]);

  const q = attempt.questions[index];
  const total = attempt.questions.length;
  const answered = attempt.questions.filter((x) => answers[x.id] != null).length;

  async function pick(optionIndex: number) {
    const next = { ...answers, [q.id]: optionIndex };
    answersRef.current = next;
    setAnswers(next);
    setSaveState("saving");
    try {
      await api(`/attempts/${attempt.attempt_id}/answers`, {
        method: "PUT",
        json: { answers: [{ question_id: q.id, selected_index: optionIndex }] },
      });
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }

  const submit = useCallback(
    async (force = false) => {
      const missing = total - Object.values(answersRef.current).filter((v) => v != null).length;
      if (
        !force &&
        missing > 0 &&
        !confirm(`${missing} question${missing > 1 ? "s are" : " is"} unanswered. Submit anyway?`)
      )
        return;
      setSubmitting(true);
      setError("");
      await flushSignals();
      try {
        const res = await api<Result>(`/attempts/${attempt.attempt_id}/submit`, {
          method: "POST",
          json: {
            answers: Object.entries(answersRef.current).map(([question_id, selected_index]) => ({
              question_id,
              selected_index,
            })),
          },
        });
        router.push(`/candidate/results/${res.attempt_id}`);
      } catch (e) {
        setError(errorText(e));
        setSubmitting(false);
      }
    },
    [attempt.attempt_id, router, total, flushSignals],
  );

  const onExpire = useCallback(() => void submit(true), [submit]);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="font-semibold">{attempt.assessment_title}</p>
        <div className="flex items-center gap-4">
          <span className="text-muted" aria-live="polite">
            {saveState === "saving"
              ? "Saving…"
              : saveState === "saved"
                ? "Saved"
                : saveState === "error"
                  ? "Not saved. Check your connection."
                  : ""}
          </span>
          {attempt.deadline && <Countdown deadline={attempt.deadline} onExpire={onExpire} />}
        </div>
      </div>

      <nav aria-label="Questions" className="mb-4 flex flex-wrap gap-1.5">
        {attempt.questions.map((x, i) => (
          <button
            key={x.id}
            onClick={() => setIndex(i)}
            aria-current={i === index ? "step" : undefined}
            aria-label={`Question ${i + 1}${answers[x.id] != null ? ", answered" : ""}`}
            className={`h-8 w-8 rounded-lg border text-sm font-semibold tabular-nums ${
              i === index
                ? "border-pencil bg-pencil text-white"
                : answers[x.id] != null
                  ? "border-ink/30 bg-marker/60"
                  : "border-line bg-sheet text-muted"
            }`}
          >
            {i + 1}
          </button>
        ))}
      </nav>

      <Sheet>
        <p className="text-sm text-muted">
          Question {index + 1} of {total}
          {q.topic && `, ${q.topic}`}
        </p>
        <h1 className="mt-2 font-sans text-lg font-semibold leading-snug"><Md text={q.prompt} /></h1>
        <fieldset className="mt-5">
          <legend className="sr-only">Choose one answer</legend>
          <div className="space-y-2">
            {q.options.map((o, i) => {
              const selected = answers[q.id] === i;
              return (
                <label
                  key={i}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 transition-colors ${
                    selected ? "border-ink/40 bg-marker/70" : "border-line hover:border-ink/30"
                  }`}
                >
                  <input
                    type="radio"
                    name={q.id}
                    checked={selected}
                    onChange={() => pick(i)}
                    className="mt-1 h-4 w-4 accent-ink"
                  />
                  <span><Md text={o} /></span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <div className="mt-6 flex justify-between gap-2">
          <Button variant="secondary" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            Previous
          </Button>
          {index < total - 1 ? (
            <Button onClick={() => setIndex(index + 1)}>Next question</Button>
          ) : (
            <Button onClick={() => submit()} disabled={submitting}>
              {submitting ? "Submitting…" : "Submit test"}
            </Button>
          )}
        </div>
      </Sheet>
      <div className="mt-4 flex items-center justify-between text-sm text-muted">
        <span>
          {answered} of {total} answered
        </span>
        {index < total - 1 && (
          <button
            className="font-semibold text-pencil hover:underline"
            onClick={() => submit()}
            disabled={submitting}
          >
            Submit now
          </button>
        )}
      </div>
      <div className="mt-3">
        <ErrorNote>{error}</ErrorNote>
      </div>
    </div>
  );
}

export default function TakePage() {
  const { code } = useParams<{ code: string }>();
  const { user } = useSession();
  const { data: invite, error } = useData<InvitePreview>(`/invites/${code}`);
  const [attempt, setAttempt] = useState<AttemptStart | null>(null);
  const [startError, setStartError] = useState("");
  const [starting, setStarting] = useState(false);

  if (attempt) return <Test attempt={attempt} />;
  if (error)
    return (
      <div className="mx-auto max-w-md text-center">
        <h1 className="text-2xl font-semibold">This link isn&apos;t active</h1>
        <p className="mt-2 text-muted">
          The test may have closed, or the link may be incomplete. Ask the recruiter who sent it
          for a new link.
        </p>
      </div>
    );
  if (!invite || user === undefined) return <Loading />;

  async function start() {
    setStarting(true);
    setStartError("");
    try {
      setAttempt(await api<AttemptStart>(`/invites/${code}/start`, { method: "POST" }));
    } catch (e) {
      setStartError(errorText(e));
      setStarting(false);
    }
  }

  const next = encodeURIComponent(`/take/${code}`);

  return (
    <div className="mx-auto max-w-xl">
      <p className="text-sm text-muted">Sent by {invite.company_contact}</p>
      <h1 className="mt-1 text-3xl font-semibold">{invite.title}</h1>
      <Sheet className="mt-6">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
          <div>
            <dt className="text-muted">Role</dt>
            <dd className="font-semibold">
              {invite.job_role} ({difficultyLabel[invite.difficulty].toLowerCase()})
            </dd>
          </div>
          <div>
            <dt className="text-muted">Questions</dt>
            <dd className="font-semibold">{invite.question_count} multiple choice</dd>
          </div>
          <div>
            <dt className="text-muted">Time</dt>
            <dd className="font-semibold">
              {invite.time_limit_minutes ? `${invite.time_limit_minutes} minutes` : "No time limit"}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Skills</dt>
            <dd className="font-semibold">{invite.skills.join(", ")}</dd>
          </div>
        </dl>
        <p className="mt-6 text-sm text-muted">
          Your answers save as you go, so you can close the tab and come back. You can submit once.
          The recruiter sees how long you spent and whether you switched tabs or pasted text.
          {invite.time_limit_minutes
            ? " The timer starts when you press Start and keeps running if you leave."
            : ""}
        </p>
        <div className="mt-6 space-y-3">
          {user?.role === "candidate" ? (
            <Button onClick={start} disabled={starting}>
              {starting ? "Starting…" : "Start the test"}
            </Button>
          ) : user?.role === "recruiter" ? (
            <p className="text-sm font-semibold">
              You are signed in as a recruiter. Sign in with a candidate account to take this test.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              <ButtonLink href={`/signup?next=${next}`}>Create an account to start</ButtonLink>
              <ButtonLink href={`/login?next=${next}`} variant="secondary">
                Sign in
              </ButtonLink>
            </div>
          )}
          <ErrorNote>{startError}</ErrorNote>
        </div>
      </Sheet>
    </div>
  );
}
