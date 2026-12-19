"use client";

import Link from "next/link";
import { ArrowUpRight, CircleCheck, Gauge, Trophy, Users } from "lucide-react";
import { BarList, ColumnChart, StatTile } from "@/components/charts";
import { ButtonLink, CardHeader, EmptyState, ErrorNote, Loading, PageTitle, Sheet } from "@/components/ui";
import { pct, stageLabel } from "@/lib/format";
import { useSession } from "@/lib/session";
import type { Overview, Stage } from "@/lib/types";
import { useData } from "@/lib/use-data";

const funnel: Stage[] = ["to_review", "shortlisted", "interviewing", "hired", "rejected"];

function shortDay(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function RateBar({ value }: { value: number | null }) {
  if (value === null) return <span className="text-muted">–</span>;
  const p = Math.round(value * 100);
  return (
    <span className="inline-flex items-center justify-end gap-2.5">
      <span className="hidden h-1.5 w-16 rounded-full bg-slate-100 sm:block">
        <span
          className={`block h-1.5 rounded-full ${p >= 50 ? "bg-pass" : "bg-warn"}`}
          style={{ width: `${Math.max(p, 3)}%` }}
        />
      </span>
      <span className="w-9 text-right tabular-nums">{p}%</span>
    </span>
  );
}

export default function Dashboard() {
  const { user } = useSession();
  const { data: o, error } = useData<Overview>("/analytics/overview");
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!o) return <Loading />;

  const k = o.kpis;
  const empty = k.candidates === 0;
  const last7 = o.submissions_by_day.slice(-7).reduce((n, d) => n + d.count, 0);
  const firstName = user?.full_name.split(" ")[0] ?? "";

  return (
    <>
      <PageTitle
        title={`${greeting()}${firstName ? `, ${firstName}` : ""}`}
        description={`Here's how hiring is going at ${user?.org_name ?? "your team"}.`}
      >
        <ButtonLink href="/recruiter/candidates" variant="secondary">
          Review candidates
        </ButtonLink>
        <ButtonLink href="/recruiter/new">Create a test</ButtonLink>
      </PageTitle>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Candidates"
          value={String(k.candidates)}
          detail={`Across ${k.published_tests} live tests`}
          icon={<Users className="h-4 w-4" />}
        />
        <StatTile
          label="Completed"
          value={String(k.completed)}
          detail={`${pct(k.completion_rate)} completion rate`}
          icon={<CircleCheck className="h-4 w-4" />}
        />
        <StatTile
          label="Average score"
          value={k.avg_score === null ? "–" : `${Math.round(k.avg_score)}%`}
          detail="All completed tests"
          icon={<Gauge className="h-4 w-4" />}
        />
        <StatTile
          label="Pass rate"
          value={pct(k.pass_rate)}
          detail="Against each test's pass mark"
          icon={<Trophy className="h-4 w-4" />}
        />
      </div>

      {empty ? (
        <div className="mt-6">
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No candidates yet"
            action={<ButtonLink href="/recruiter/tests">Go to tests</ButtonLink>}
          >
            Publish a test and share its link. Scores, the hiring pipeline and skill gaps show up
            here as candidates finish.
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            <Sheet className="!p-6 lg:col-span-3">
              <CardHeader title="Submissions" description={`Last 30 days, ${last7} in the past week`} />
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
            <Sheet className="!p-6 lg:col-span-2">
              <CardHeader title="Score distribution" description="Completed tests by score band" />
              <ColumnChart
                title="Number of candidates per score band"
                data={o.score_histogram.map((b) => ({
                  label: b.label.split("–")[0],
                  value: b.count,
                  tip: `${b.label}%`,
                }))}
                labelEvery={2}
              />
            </Sheet>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Sheet className="!p-6">
              <CardHeader
                title="Hiring pipeline"
                description={
                  (o.stage_counts.in_progress ?? 0) > 0
                    ? `${o.stage_counts.in_progress} candidates still taking a test`
                    : "Candidates by stage"
                }
                action={
                  <Link
                    href="/recruiter/candidates"
                    className="inline-flex items-center gap-1 text-sm font-medium text-pencil hover:text-pencil-dark"
                  >
                    View all <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                }
              />
              <BarList
                items={funnel.map((s) => ({ label: stageLabel[s], value: o.stage_counts[s] ?? 0 }))}
              />
            </Sheet>
            <Sheet className="!p-6">
              <CardHeader title="Accuracy by skill" description="Share of correct answers across all tests" />
              <BarList
                items={o.skills.slice(0, 6).map((s) => ({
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

      <Sheet className="mt-6 overflow-hidden !p-0">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="text-[0.95rem] font-semibold tracking-tight">Test performance</h2>
          <Link href="/recruiter/tests" className="text-sm font-medium text-pencil hover:text-pencil-dark">
            All tests
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-paper text-left text-xs font-medium tracking-wide text-muted uppercase">
              <tr>
                <th className="px-6 py-3 font-medium">Test</th>
                <th className="px-6 py-3 text-right font-medium">Started</th>
                <th className="px-6 py-3 text-right font-medium">Completed</th>
                <th className="px-6 py-3 text-right font-medium">Avg. score</th>
                <th className="px-6 py-3 text-right font-medium">Pass rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {o.tests.map((t) => (
                <tr key={t.assessment_id} className="transition-colors hover:bg-paper/70">
                  <td className="px-6 py-3.5">
                    <Link href={`/recruiter/a/${t.assessment_id}`} className="font-medium hover:text-pencil">
                      {t.title}
                    </Link>
                  </td>
                  <td className="px-6 py-3.5 text-right tabular-nums">{t.started}</td>
                  <td className="px-6 py-3.5 text-right tabular-nums">{t.completed}</td>
                  <td className="px-6 py-3.5 text-right tabular-nums">
                    {t.avg_score === null ? "–" : `${Math.round(t.avg_score)}%`}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <RateBar value={t.pass_rate} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Sheet>
    </>
  );
}
