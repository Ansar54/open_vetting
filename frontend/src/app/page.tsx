import {
  ArrowRight,
  BarChart3,
  Check,
  ClipboardList,
  Container,
  Database,
  Eye,
  FileCode2,
  GitBranch,
  KeyRound,
  LayoutDashboard,
  Library,
  Link2,
  Lock,
  Server,
  ShieldCheck,
  Sparkles,
  Timer,
  Users,
  Workflow,
} from "lucide-react";
import { DemoButton } from "@/components/demo-button";
import { GithubIcon } from "@/components/github-icon";
import { Md } from "@/components/inline-code";
import { ScoreMark } from "@/components/score-mark";
import { ButtonLink } from "@/components/ui";

const repo = "https://github.com/Ansar54/open_vetting";

const stack = ["Next.js", "React", "TypeScript", "FastAPI", "PostgreSQL", "Gemini", "Docker", "Playwright"];

const features = [
  {
    icon: Sparkles,
    title: "AI question generation",
    body: "Pick the role, seniority and skills. Gemini drafts scenario-based questions with an answer key and explanation, returned as schema-validated JSON.",
  },
  {
    icon: ShieldCheck,
    title: "Deterministic scoring",
    body: "Scores come from the stored answer key on the server, never from a model's guess. The key never reaches the candidate's browser.",
  },
  {
    icon: Workflow,
    title: "Shared hiring pipeline",
    body: "Move candidates through review, shortlist, interview and hire. Leave notes your whole team can see.",
  },
  {
    icon: BarChart3,
    title: "Skill-gap analytics",
    body: "See score distributions, pass rates and accuracy per skill across every test, computed in SQL.",
  },
  {
    icon: Eye,
    title: "Integrity signals",
    body: "Tab switches and paste events are recorded during a test and surfaced as context for the interview.",
  },
  {
    icon: Library,
    title: "Teams and question library",
    body: "Invite colleagues with roles, and save reviewed questions to a shared library for reuse.",
  },
];

const steps = [
  {
    icon: ClipboardList,
    title: "Describe the role",
    body: "Enter the job, level and skills. Review and edit the drafted questions, then publish.",
  },
  {
    icon: Link2,
    title: "Share one link",
    body: "Candidates sign up from the link and take a timed test that autosaves as they go.",
  },
  {
    icon: LayoutDashboard,
    title: "Compare and decide",
    body: "Ranked results, per-skill breakdowns and a pipeline your whole team works from.",
  },
];

const engineering = [
  { icon: Lock, label: "Argon2id hashing, JWT in httpOnly SameSite cookies, login rate limiting" },
  { icon: KeyRound, label: "Role checks on every endpoint, multi-tenant team isolation" },
  { icon: Database, label: "PostgreSQL with reversible Alembic migrations" },
  { icon: FileCode2, label: "Typed end to end: Pydantic schemas and strict TypeScript" },
  { icon: GitBranch, label: "GitHub Actions: ruff, pytest, ESLint, tsc, build, Playwright E2E" },
  { icon: Container, label: "Dockerised services, one-command local stack, Render blueprint" },
];

const sample = {
  prompt:
    "A query filtering `WHERE lower(email) = $1` ignores the index on `email`. What's the fix?",
  options: [
    "Add `LIMIT 1` to the query",
    "Run `VACUUM FULL` on the table",
    "Create an expression index on `lower(email)`",
    "Drop all indexes and use `citext`",
  ],
  picked: 2,
};

/* A static, simplified picture of the recruiter dashboard for the hero. */
function ProductPreview() {
  const bars = [3, 5, 4, 7, 6, 9, 5, 8, 11, 7, 10, 13, 9, 12];
  const people = [
    ["Priya Sharma", "Backend Engineer", 92, "Shortlisted", "bg-sky-50 text-sky-700"],
    ["Daniel Okafor", "Frontend Engineer", 84, "Interviewing", "bg-amber-50 text-amber-800"],
    ["Mei Lin", "Data Analyst", 78, "To review", "bg-indigo-50 text-indigo-700"],
  ] as const;
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_40px_80px_-32px_rgb(15_23_42/0.35)] ring-1 ring-slate-900/5">
      <div className="flex items-center gap-2 border-b border-line bg-slate-50 px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        <span className="ml-3 hidden rounded-md bg-white px-3 py-0.5 text-xs text-muted ring-1 ring-line sm:block">
          openvetting.app/recruiter
        </span>
      </div>
      <div className="flex">
        <div className="hidden w-44 shrink-0 bg-night p-3 md:block">
          <div className="mb-4 flex items-center gap-2 px-1">
            <span className="h-5 w-5 rounded-md bg-indigo-500" />
            <span className="h-2 w-16 rounded bg-white/30" />
          </div>
          {[LayoutDashboard, ClipboardList, Users, Library].map((Icon, i) => (
            <div
              key={i}
              className={`mb-1 flex items-center gap-2 rounded-md px-2 py-1.5 ${i === 0 ? "bg-white/10" : ""}`}
            >
              <Icon className={`h-3.5 w-3.5 ${i === 0 ? "text-indigo-300" : "text-slate-500"}`} />
              <span className={`h-1.5 rounded ${i === 0 ? "w-16 bg-white/60" : "w-12 bg-white/20"}`} />
            </div>
          ))}
        </div>
        <div className="min-w-0 flex-1 bg-paper p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Candidates", "128"],
              ["Completed", "114"],
              ["Avg. score", "71%"],
              ["Pass rate", "58%"],
            ].map(([l, v]) => (
              <div key={l} className="rounded-lg border border-line bg-white p-3">
                <p className="text-[0.65rem] font-medium text-muted">{l}</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{v}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-5">
            <div className="rounded-lg border border-line bg-white p-3 sm:col-span-3">
              <p className="text-[0.7rem] font-semibold">Submissions</p>
              <div className="mt-3 flex h-24 items-end gap-1.5">
                {bars.map((b, i) => (
                  <span
                    key={i}
                    className="flex-1 rounded-t-sm bg-gradient-to-t from-indigo-600 to-indigo-400"
                    style={{ height: `${(b / 13) * 100}%` }}
                  />
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-line bg-white p-3 sm:col-span-2">
              <p className="text-[0.7rem] font-semibold">Accuracy by skill</p>
              {[
                ["PostgreSQL", 82],
                ["React", 74],
                ["APIs", 46],
              ].map(([l, v]) => (
                <div key={l} className="mt-2.5">
                  <div className="flex justify-between text-[0.65rem]">
                    <span className="font-medium">{l}</span>
                    <span className="text-muted tabular-nums">{v}%</span>
                  </div>
                  <div className="mt-1 h-1 rounded-full bg-slate-100">
                    <div
                      className={`h-1 rounded-full ${Number(v) >= 50 ? "bg-emerald-500" : "bg-red-500"}`}
                      style={{ width: `${v}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 divide-y divide-line rounded-lg border border-line bg-white">
            {people.map(([n, r, s, stage, tone]) => (
              <div key={n} className="flex items-center gap-3 px-3 py-2">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-indigo-100 text-[0.6rem] font-semibold text-indigo-700">
                  {n
                    .split(" ")
                    .map((w) => w[0])
                    .join("")}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.7rem] font-medium">{n}</p>
                  <p className="truncate text-[0.6rem] text-muted">{r}</p>
                </div>
                <span className={`hidden rounded-full px-2 py-0.5 text-[0.6rem] font-medium sm:inline ${tone}`}>
                  {stage}
                </span>
                <span className="w-8 text-right text-[0.7rem] font-semibold text-emerald-600 tabular-nums">{s}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionHeading({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold text-pencil">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">{title}</h2>
      <p className="mt-4 text-base text-muted sm:text-lg">{body}</p>
    </div>
  );
}

export default function Landing() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-white">
        <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
        <div className="absolute inset-x-0 -top-40 h-[32rem] bg-[radial-gradient(50%_50%_at_50%_50%,rgb(99_102_241/0.18),transparent)]" />
        <div className="relative mx-auto max-w-6xl px-5 pt-20 pb-16 sm:px-8 sm:pt-28">
          <div className="mx-auto max-w-3xl text-center">
            <a
              href={repo}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-muted shadow-sm hover:text-ink"
            >
              <span className="rounded-full bg-pencil/10 px-2 py-0.5 text-pencil">Open source</span>
              FastAPI, PostgreSQL and Next.js
              <ArrowRight className="h-3 w-3" aria-hidden />
            </a>
            <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-6xl">
              Hire on evidence,{" "}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 bg-clip-text text-transparent">
                not on résumés.
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
              Open Vetting turns a job description into a role-specific skills test in minutes.
              Candidates take it from a link, answers are scored against your answer key, and your
              team compares everyone in one shared pipeline.
            </p>
            <div className="mt-9 flex flex-wrap items-start justify-center gap-3">
              <DemoButton variant="dark" label="Try the live demo" className="!px-5 !py-2.5" />
              <ButtonLink href="/signup?role=recruiter" variant="secondary" className="!px-5 !py-2.5">
                Create a test <ArrowRight className="h-4 w-4" aria-hidden />
              </ButtonLink>
            </div>
            <p className="mt-4 text-xs text-muted">
              The demo opens a sample team with live tests and 32 candidates. No sign-up needed.
            </p>
          </div>

          <div className="relative mx-auto mt-16 max-w-5xl">
            <div className="absolute -inset-x-8 -inset-y-6 -z-0 rounded-[2rem] bg-gradient-to-b from-indigo-100/60 to-transparent blur-2xl" />
            <div className="relative">
              <ProductPreview />
            </div>
          </div>
        </div>
      </section>

      {/* Stack strip */}
      <section className="border-y border-line bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-5 py-6 sm:px-8">
          <span className="text-xs font-medium tracking-wider text-muted uppercase">Built with</span>
          {stack.map((s) => (
            <span key={s} className="text-sm font-semibold text-slate-500">
              {s}
            </span>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-16 bg-white py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <SectionHeading
            eyebrow="Features"
            title="Everything a hiring team needs to screen well"
            body="From the first draft of a question to the final hiring decision, in one workspace."
          />
          <div className="mt-16 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="bg-white p-8">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-pencil/10 text-pencil">
                  <f.icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="mt-5 text-base font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-16 bg-paper py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <SectionHeading
            eyebrow="How it works"
            title="From job description to shortlist in three steps"
            body="No spreadsheets, no copy-pasted quizzes, no guessing who did well."
          />
          <ol className="mt-16 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="relative rounded-2xl border border-line bg-white p-8 shadow-[var(--shadow-card)]">
                <span className="absolute top-8 right-8 text-5xl font-semibold text-slate-100 tabular-nums">
                  0{i + 1}
                </span>
                <span className="relative grid h-10 w-10 place-items-center rounded-lg bg-ink text-white">
                  <s.icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="relative mt-5 text-base font-semibold">{s.title}</h3>
                <p className="relative mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Candidate experience */}
      <section className="bg-white py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-pencil">Candidate experience</p>
            <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">Practical questions, a fair test</h2>
            <p className="mt-4 text-lg text-muted">
              Candidates answer real scenarios from the job, not trivia. The test works on any
              device and picks up where they left off.
            </p>
            <ul className="mt-8 space-y-4">
              {[
                [Timer, "Server-enforced time limits, so the clock can't be paused"],
                [Check, "Answers autosave, so a dropped connection loses nothing"],
                [ShieldCheck, "Instant feedback by skill after submitting"],
                [Server, "The answer key stays on the server the whole time"],
              ].map(([Icon, text]) => {
                const I = Icon as typeof Timer;
                return (
                  <li key={text as string} className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                      <I className="h-3.5 w-3.5" aria-hidden />
                    </span>
                    <span className="text-sm text-ink">{text as string}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <figure className="relative rounded-2xl border border-line bg-white p-7 shadow-[var(--shadow-lift)]">
            <div className="flex items-center justify-between">
              <figcaption className="text-xs font-medium text-muted">Question 3 of 8 · PostgreSQL</figcaption>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-muted tabular-nums">
                <Timer className="h-3.5 w-3.5" aria-hidden /> 14:32
              </span>
            </div>
            <div className="mt-3 h-1 rounded-full bg-slate-100">
              <div className="h-1 w-3/8 rounded-full bg-pencil" />
            </div>
            <p className="mt-5 font-medium">
              <Md text={sample.prompt} />
            </p>
            <ol className="mt-5 space-y-2.5">
              {sample.options.map((o, i) => (
                <li
                  key={o}
                  className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm ${
                    i === sample.picked ? "border-pencil bg-pencil/5 ring-4 ring-pencil/10" : "border-line"
                  }`}
                >
                  <span
                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[0.6rem] font-semibold ${
                      i === sample.picked ? "border-pencil bg-pencil text-white" : "border-slate-300 text-muted"
                    }`}
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                  <Md text={o} />
                </li>
              ))}
            </ol>
            <div className="absolute -right-4 -bottom-10 hidden rounded-2xl border border-line bg-white p-3 shadow-[var(--shadow-lift)] sm:block">
              <ScoreMark score={85} passed size="lg" />
            </div>
          </figure>
        </div>
      </section>

      {/* Engineering */}
      <section id="engineering" className="relative scroll-mt-16 overflow-hidden bg-night py-24 text-white">
        <div className="absolute inset-0 opacity-70 [background:radial-gradient(40%_50%_at_85%_10%,rgb(99_102_241/0.35),transparent),radial-gradient(40%_40%_at_0%_100%,rgb(14_165_233/0.2),transparent)]" />
        <div className="relative mx-auto grid max-w-6xl gap-16 px-5 sm:px-8 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <p className="text-sm font-semibold text-indigo-300">Engineering</p>
            <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">Built like a production service</h2>
            <p className="mt-4 text-lg text-slate-400">
              A typed FastAPI backend and a Next.js app, with security, migrations, tests and
              deployment treated as first-class parts of the product.
            </p>
            <div className="mt-10 grid grid-cols-3 gap-4">
              {[
                ["45+", "backend tests"],
                ["E2E", "Playwright in CI"],
                ["1 cmd", "docker compose up"],
              ].map(([v, l]) => (
                <div key={l} className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-2xl font-semibold">{v}</p>
                  <p className="mt-1 text-xs text-slate-400">{l}</p>
                </div>
              ))}
            </div>
            <a
              href={repo}
              className="mt-10 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-slate-100"
            >
              <GithubIcon /> Read the source on GitHub
            </a>
          </div>
          <ul className="grid gap-3 self-center sm:grid-cols-2">
            {engineering.map((e) => (
              <li key={e.label} className="rounded-xl border border-white/10 bg-white/[0.04] p-5">
                <e.icon className="h-5 w-5 text-indigo-300" aria-hidden />
                <p className="mt-3 text-sm leading-relaxed text-slate-300">{e.label}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-white py-24">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-700 px-8 py-16 text-center shadow-[var(--shadow-lift)] sm:px-16">
            <div className="bg-grid absolute inset-0 opacity-20 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
            <h2 className="relative text-3xl font-semibold text-white sm:text-4xl">See it with real data</h2>
            <p className="relative mx-auto mt-4 max-w-xl text-indigo-100">
              Open the demo workspace to explore tests, candidates, the pipeline and analytics. It
              takes one click.
            </p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3">
              <DemoButton variant="secondary" label="Open the demo workspace" className="!px-5 !py-2.5" />
              <ButtonLink
                href="/signup?role=recruiter"
                className="!bg-white/10 !px-5 !py-2.5 ring-1 ring-white/30 hover:!bg-white/20"
              >
                Create your workspace
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
