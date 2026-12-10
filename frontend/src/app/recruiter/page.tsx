"use client";

import Link from "next/link";
import { BarList, ColumnChart, StatTile } from "@/components/charts";
import { ButtonLink, ErrorNote, Loading, PageTitle, Sheet } from "@/components/ui";
import { pct, stageLabel } from "@/lib/format";
import { useSession } from "@/lib/session";
import type { Overview, Stage } from "@/lib/types";
import { useData } from "@/lib/use-data";

const funnel: Stage[] = ["to_review", "shortlisted", "interviewing", "hired", "rejected"];

function shortDay(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export default function Dashboard() {
  const { user } = useSession();
  const { data: o, error } = useData<Overview>("/analytics/overview");
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!o) return <Loading />;

  const k = o.kpis;
  const empty = k.candidates === 0;
  const last7 = o.submissions_by_day.slice(-7).reduce((n, d) => n + d.count, 0);

  return (
    <>
      <PageTitle title={`${user?.org_name ?? "Your team"}`}>
        <ButtonLink href="/recruiter/new">Create a test</ButtonLink>
      </PageTitle>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Candidates" value={String(k.candidates)} detail={`${k.published_tests} live tests`} />
        <StatTile
          label="Completed"
          value={String(k.completed)}
          detail={`${pct(k.completion_rate)} of those who started`}
        />
        <StatTile label="Average score" value={k.avg_score === null ? "–" : `${Math.round(k.avg_score)}%`} />
        <StatTile label="Pass rate" value={pct(k.pass_rate)} detail="Against each test's pass mark" />
      </div>

      {empty ? (
        <Sheet className="mt-6 text-center">
          <h2 className="text-xl font-bold">No candidates yet</h2>
          <p className="mx-auto mt-2 max-w-md text-muted">
            Publish a test and share its link. Scores, the hiring pipeline and skill gaps show up
            here as candidates finish.
          </p>
        </Sheet>
      ) : (
        <>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Sheet className="!p-5">
              <h2 className="text-lg font-bold">Submissions, last 30 days</h2>
              <p className="mb-3 text-sm text-muted">{last7} in the past week</p>
              <ColumnChart
                title="Completed tests per day, last 30 days"
                data={o.submissions_by_day.map((d) => ({
                  label: shortDay(d.day),
                  value: d.count,
                  tip: shortDay(d.day),
                }))}
                labelEvery={7}
              />
            </Sheet>
            <Sheet className="!p-5">
              <h2 className="text-lg font-bold">Score distribution</h2>
              <p className="mb-3 text-sm text-muted">Completed tests, by score band</p>
              <ColumnChart
                title="Number of candidates per score band"
                data={o.score_histogram.map((b) => ({
                  label: b.label.split("–")[0],
                  value: b.count,
                  tip: `${b.label}%`,
                }))}
                labelEvery={1}
              />
            </Sheet>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Sheet className="!p-5">
              <div className="mb-4 flex items-baseline justify-between">
                <h2 className="text-lg font-bold">Pipeline</h2>
                <Link href="/recruiter/candidates" className="text-sm font-semibold text-pencil hover:underline">
                  Open candidates
                </Link>
              </div>
              <BarList
                items={funnel.map((s) => ({ label: stageLabel[s], value: o.stage_counts[s] ?? 0 }))}
              />
              {(o.stage_counts.in_progress ?? 0) > 0 && (
                <p className="mt-4 text-sm text-muted">
                  {o.stage_counts.in_progress} still taking a test.
                </p>
              )}
            </Sheet>
            <Sheet className="!p-5">
              <h2 className="text-lg font-bold">Accuracy by skill</h2>
              <p className="mb-4 text-sm text-muted">Share of answers that were correct, all tests</p>
              <BarList
                items={o.skills.slice(0, 8).map((s) => ({
                  label: s.topic,
                  value: s.pct_correct,
                  detail: `${s.answered} answers`,
                }))}
                max={100}
                format={(v) => `${Math.round(v)}%`}
                tone={(v) => (v >= 50 ? "pass" : "fail")}
              />
            </Sheet>
          </div>
        </>
      )}

      <h2 className="mt-10 mb-3 text-xl font-bold">Tests</h2>
      <div className="overflow-x-auto rounded-lg border border-line bg-sheet">
        <table className="w-full text-sm">
          <thead className="border-b border-line text-left text-muted">
            <tr>
              <th className="px-4 py-2.5 font-semibold">Test</th>
              <th className="px-4 py-2.5 text-right font-semibold">Started</th>
              <th className="px-4 py-2.5 text-right font-semibold">Completed</th>
              <th className="px-4 py-2.5 text-right font-semibold">Average</th>
              <th className="px-4 py-2.5 text-right font-semibold">Pass rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {o.tests.map((t) => (
              <tr key={t.assessment_id} className="hover:bg-paper/60">
                <td className="px-4 py-2.5">
                  <Link href={`/recruiter/a/${t.assessment_id}`} className="font-semibold hover:underline">
                    {t.title}
                  </Link>
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums">{t.started}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{t.completed}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">
                  {t.avg_score === null ? "–" : `${Math.round(t.avg_score)}%`}
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums">{pct(t.pass_rate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
