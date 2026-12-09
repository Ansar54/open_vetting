"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RequireRole } from "@/components/require-role";
import { Button, ErrorNote, Field, Input, PageTitle, Select, Sheet } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import type { AssessmentDetail } from "@/lib/types";

function NewForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"" | "create" | "generate">("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const skills = String(f.get("skills"))
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const limit = Number(f.get("time_limit_minutes"));
    setError("");
    setBusy("create");
    try {
      const a = await api<AssessmentDetail>("/assessments", {
        method: "POST",
        json: {
          title: f.get("title"),
          job_role: f.get("job_role"),
          skills,
          difficulty: f.get("difficulty"),
          time_limit_minutes: limit > 0 ? limit : null,
          pass_threshold: Number(f.get("pass_threshold")),
        },
      });
      setBusy("generate");
      try {
        await api(`/assessments/${a.id}/generate`, {
          method: "POST",
          json: { count: Number(f.get("count")) },
        });
      } catch {
        // The test exists; the editor lets them retry generation.
      }
      router.push(`/recruiter/a/${a.id}`);
    } catch (err) {
      setError(errorText(err));
      setBusy("");
    }
  }

  return (
    <Sheet>
      <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Test name" hint="Candidates see this name.">
            <Input name="title" required maxLength={200} placeholder="Backend engineer screen, Q1" />
          </Field>
        </div>
        <Field label="Role">
          <Input name="job_role" required maxLength={120} placeholder="Backend Engineer" />
        </Field>
        <Field label="Seniority">
          <Select name="difficulty" defaultValue="mid">
            <option value="junior">Junior</option>
            <option value="mid">Mid-level</option>
            <option value="senior">Senior</option>
          </Select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Skills to test" hint="Separate with commas. Up to 10.">
            <Input name="skills" required placeholder="Python, PostgreSQL, REST API design" />
          </Field>
        </div>
        <Field label="Number of questions">
          <Input name="count" type="number" min={1} max={25} defaultValue={10} required />
        </Field>
        <Field label="Time limit in minutes" hint="Leave empty for no limit.">
          <Input name="time_limit_minutes" type="number" min={1} max={240} placeholder="20" />
        </Field>
        <Field label="Pass mark (%)">
          <Input name="pass_threshold" type="number" min={0} max={100} defaultValue={70} required />
        </Field>
        <div className="flex items-end sm:col-span-2">
          <div className="w-full space-y-3">
            <ErrorNote>{error}</ErrorNote>
            <Button type="submit" disabled={!!busy}>
              {busy === "create"
                ? "Saving…"
                : busy === "generate"
                  ? "Writing questions…"
                  : "Create and write questions"}
            </Button>
          </div>
        </div>
      </form>
    </Sheet>
  );
}

export default function NewAssessmentPage() {
  return (
    <RequireRole role="recruiter">
      {() => (
        <>
          <PageTitle title="Create a test" />
          <NewForm />
        </>
      )}
    </RequireRole>
  );
}
