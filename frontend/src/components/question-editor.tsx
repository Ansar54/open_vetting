"use client";

import { useState } from "react";
import type { QuestionDraft } from "@/lib/types";
import { Button, ErrorNote, Field, Input, Textarea } from "./ui";

export const emptyQuestion = (): QuestionDraft => ({
  prompt: "",
  options: ["", "", "", ""],
  correct_index: 0,
  explanation: "",
  topic: "",
});

export function QuestionEditor({
  initial,
  onSave,
  onCancel,
}: {
  initial: QuestionDraft;
  onSave: (q: QuestionDraft) => Promise<void>;
  onCancel: () => void;
}) {
  const [q, setQ] = useState<QuestionDraft>(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const options = q.options.map((o) => o.trim());
    if (options.some((o) => !o)) return setError("Fill in every option or remove the empty one.");
    setBusy(true);
    setError("");
    try {
      await onSave({ ...q, options });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="Question">
        <Textarea
          rows={3}
          required
          value={q.prompt}
          onChange={(e) => setQ({ ...q, prompt: e.target.value })}
        />
      </Field>
      <fieldset>
        <legend className="text-sm font-semibold">Options</legend>
        <p className="text-sm text-muted">Select the correct answer.</p>
        <div className="mt-2 space-y-2">
          {q.options.map((opt, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="radio"
                name="correct"
                aria-label={`Option ${i + 1} is correct`}
                checked={q.correct_index === i}
                onChange={() => setQ({ ...q, correct_index: i })}
                className="h-4 w-4 accent-pass"
              />
              <Input
                aria-label={`Option ${i + 1}`}
                value={opt}
                onChange={(e) => {
                  const options = [...q.options];
                  options[i] = e.target.value;
                  setQ({ ...q, options });
                }}
              />
              {q.options.length > 2 && (
                <button
                  type="button"
                  className="px-2 text-sm text-muted hover:text-fail"
                  aria-label={`Remove option ${i + 1}`}
                  onClick={() => {
                    const options = q.options.filter((_, j) => j !== i);
                    const correct =
                      q.correct_index === i ? 0 : q.correct_index - (q.correct_index > i ? 1 : 0);
                    setQ({ ...q, options, correct_index: correct });
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
        {q.options.length < 6 && (
          <Button
            type="button"
            variant="ghost"
            className="mt-2 px-0"
            onClick={() => setQ({ ...q, options: [...q.options, ""] })}
          >
            Add option
          </Button>
        )}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
        <Field label="Skill">
          <Input value={q.topic} onChange={(e) => setQ({ ...q, topic: e.target.value })} />
        </Field>
        <Field label="Why this answer is correct">
          <Input
            value={q.explanation}
            onChange={(e) => setQ({ ...q, explanation: e.target.value })}
          />
        </Field>
      </div>
      <ErrorNote>{error}</ErrorNote>
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save question"}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
