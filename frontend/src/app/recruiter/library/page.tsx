"use client";

import { Md } from "@/components/inline-code";
import { useState } from "react";
import { emptyQuestion, QuestionEditor } from "@/components/question-editor";
import { Button, ErrorNote, Input, Loading, PageTitle, Select, Sheet } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { difficultyLabel } from "@/lib/format";
import type { Difficulty, LibraryQuestion, QuestionDraft } from "@/lib/types";
import { useData } from "@/lib/use-data";

export default function LibraryPage() {
  const { data, setData, error } = useData<LibraryQuestion[]>("/library");
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("");
  const [adding, setAdding] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>("mid");
  const [actionError, setActionError] = useState("");

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;

  const topics = [...new Set(data.map((d) => d.topic).filter(Boolean))].sort();
  const visible = data.filter(
    (d) =>
      (!topic || d.topic === topic) &&
      (!q || d.prompt.toLowerCase().includes(q.toLowerCase())),
  );

  async function create(draft: QuestionDraft) {
    const created = await api<LibraryQuestion>("/library", {
      method: "POST",
      json: { ...draft, difficulty },
    });
    setData([created, ...(data ?? [])]);
    setAdding(false);
  }

  async function remove(id: string) {
    if (!confirm("Remove this question from the library? Tests that use it keep their copy.")) return;
    try {
      await api(`/library/${id}`, { method: "DELETE" });
      setData(data?.filter((d) => d.id !== id));
    } catch (e) {
      setActionError(errorText(e));
    }
  }

  return (
    <>
      <PageTitle title="Question library" description="Reviewed questions your team can reuse in any test.">
        <Button onClick={() => setAdding(true)}>Add a question</Button>
      </PageTitle>
      <p className="-mt-4 mb-6 max-w-prose text-muted">
        Questions your team has saved for reuse. Add them to any test from its question list.
      </p>

      {adding && (
        <Sheet className="mb-6">
          <label className="mb-4 flex items-center gap-2 text-sm font-semibold">
            Seniority
            <Select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              className="!w-auto"
            >
              <option value="junior">Junior</option>
              <option value="mid">Mid-level</option>
              <option value="senior">Senior</option>
            </Select>
          </label>
          <QuestionEditor initial={emptyQuestion()} onSave={create} onCancel={() => setAdding(false)} />
        </Sheet>
      )}

      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto]">
        <Input
          type="search"
          placeholder="Search questions"
          aria-label="Search questions"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Select aria-label="Filter by skill" value={topic} onChange={(e) => setTopic(e.target.value)}>
          <option value="">All skills</option>
          {topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
      </div>
      <ErrorNote>{actionError}</ErrorNote>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-sheet px-6 py-12 text-center text-muted">
          {data.length === 0
            ? "The library is empty. Save a question from any test, or add one here."
            : "No questions match."}
        </p>
      ) : (
        <ul className="space-y-3">
          {visible.map((d) => (
            <li key={d.id}>
              <Sheet className="!p-5">
                <div className="flex items-start justify-between gap-4">
                  <p className="font-semibold"><Md text={d.prompt} /></p>
                  <span className="shrink-0 rounded-full bg-paper px-2.5 py-0.5 text-xs text-muted">
                    {d.topic || "General"}, {difficultyLabel[d.difficulty].toLowerCase()}
                  </span>
                </div>
                <p className="mt-2 text-sm">
                  <span className="text-muted">Answer: </span>
                  <span className="font-semibold text-pass"><Md text={d.options[d.correct_index]} /></span>
                </p>
                <Button variant="ghost" className="mt-2 px-0 !text-fail" onClick={() => remove(d.id)}>
                  Remove
                </Button>
              </Sheet>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
