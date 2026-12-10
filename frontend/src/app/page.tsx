import { Md } from "@/components/inline-code";
import { DemoButton } from "@/components/demo-button";
import { ScoreMark } from "@/components/score-mark";
import { ButtonLink } from "@/components/ui";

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

const stages = [
  ["To review", 9],
  ["Shortlisted", 6],
  ["Interviewing", 3],
  ["Hired", 1],
] as const;

const skills = [
  ["PostgreSQL", 82],
  ["Python", 71],
  ["API design", 44],
] as const;

export default function Landing() {
  return (
    <div className="space-y-24 py-4">
      <section className="grid items-center gap-12 md:grid-cols-[1.05fr_1fr]">
        <div>
          <h1 className="text-4xl font-bold sm:text-5xl">
            Screening tests that fit the role you are hiring for.
          </h1>
          <p className="mt-5 max-w-prose text-lg text-muted">
            Describe the role and the skills. Open Vetting drafts practical questions with an
            answer key, your team reviews them, and candidates take the test from a link. You get
            marked results, a shared hiring pipeline and the skill gaps across every applicant.
          </p>
          <div className="mt-8 flex flex-wrap items-start gap-3">
            <ButtonLink href="/signup?role=recruiter">Create a test</ButtonLink>
            <DemoButton />
          </div>
          <p className="mt-3 text-sm text-muted">
            The demo opens a sample hiring team with 3 live tests and 32 candidates.
          </p>
        </div>

        <figure className="relative rounded-lg border border-line bg-sheet p-6 shadow-[0_1px_0_var(--color-line),0_12px_32px_-18px_rgb(20_33_61/0.35)]">
          <figcaption className="text-sm text-muted">Question 3 of 8, PostgreSQL</figcaption>
          <p className="mt-2 font-semibold"><Md text={sample.prompt} /></p>
          <ol className="mt-4 space-y-2">
            {sample.options.map((o, i) => (
              <li
                key={o}
                className={`rounded-md border px-3 py-2 text-sm ${
                  i === sample.picked ? "border-ink/30 bg-marker/70" : "border-line"
                }`}
              >
                <Md text={o} />
              </li>
            ))}
          </ol>
          <div className="absolute -right-4 -bottom-10 rotate-[-6deg] sm:-right-8">
            <ScoreMark score={85} passed size="lg" />
          </div>
        </figure>
      </section>

      <section className="grid gap-10 md:grid-cols-3">
        <div>
          <h2 className="text-xl font-bold">Write the test in minutes</h2>
          <p className="mt-2 text-muted">
            Gemini drafts scenario questions for the role and seniority you pick. Each comes with
            the correct answer and a short explanation, so you can check it before publishing.
            Keep the good ones in a shared question library.
          </p>
        </div>
        <div>
          <h2 className="text-xl font-bold">Marked against your key</h2>
          <p className="mt-2 text-muted">
            Scores come from the stored answer key, never from an AI guess, so the same answers
            always get the same score. The key never reaches the candidate&apos;s browser.
          </p>
        </div>
        <div>
          <h2 className="text-xl font-bold">Decide together</h2>
          <p className="mt-2 text-muted">
            Invite your team, move candidates through review, shortlist and interview, and leave
            notes. Activity signals such as tab switches show up as context for the interview.
          </p>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-line bg-sheet p-6">
          <h3 className="font-bold">Your pipeline at a glance</h3>
          <ul className="mt-4 space-y-3">
            {stages.map(([label, n]) => (
              <li key={label}>
                <div className="flex justify-between text-sm">
                  <span className="font-semibold">{label}</span>
                  <span className="tabular-nums text-muted">{n}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-line/50">
                  <div className="h-2 rounded-full bg-pencil" style={{ width: `${(n / 9) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-line bg-sheet p-6">
          <h3 className="font-bold">Where applicants struggle</h3>
          <ul className="mt-4 space-y-3">
            {skills.map(([label, v]) => (
              <li key={label}>
                <div className="flex justify-between text-sm">
                  <span className="font-semibold">{label}</span>
                  <span className="tabular-nums text-muted">{v}% correct</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-line/50">
                  <div className={`h-2 rounded-full ${v >= 50 ? "bg-pass" : "bg-fail"}`} style={{ width: `${v}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-line pt-10">
        <h2 className="text-xl font-bold">How it&apos;s built</h2>
        <p className="mt-2 max-w-prose text-muted">
          FastAPI and PostgreSQL behind a Next.js app, with Argon2 password hashing, httpOnly
          session cookies, team roles and analytics computed in SQL. Gemini returns questions as
          schema-validated JSON. Tested with pytest and Playwright, shipped with Docker and
          GitHub Actions.
        </p>
        <a
          href="https://github.com/Ansar54/open_vetting"
          className="mt-4 inline-block font-semibold text-pencil hover:underline"
        >
          Read the source on GitHub
        </a>
      </section>
    </div>
  );
}
