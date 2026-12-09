import { ScoreMark } from "@/components/score-mark";
import { ButtonLink } from "@/components/ui";

const sample = {
  prompt:
    "A Postgres query that filters on `created_at` got slow after the table hit 40M rows. What do you check first?",
  options: [
    "Increase the server's RAM",
    "Run EXPLAIN ANALYZE and look for a sequential scan",
    "Rewrite the query using an ORM",
    "Move the table to a NoSQL store",
  ],
  picked: 1,
};

export default function Landing() {
  return (
    <div className="grid items-center gap-12 py-6 md:grid-cols-[1.05fr_1fr]">
      <div>
        <h1 className="text-4xl font-bold sm:text-5xl">
          Screening tests that fit the role you are hiring for.
        </h1>
        <p className="mt-5 max-w-prose text-lg text-muted">
          Describe the role and the skills. Open Vetting drafts practical multiple-choice questions
          with an answer key, you review them, and candidates take the test from a link. Scores are
          marked against your key, broken down by skill.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/signup?role=recruiter">Create a test</ButtonLink>
          <ButtonLink href="/login" variant="secondary">
            I have an invite
          </ButtonLink>
        </div>
      </div>

      <figure className="relative rounded-lg border border-line bg-sheet p-6 shadow-[0_1px_0_var(--color-line),0_12px_32px_-18px_rgb(20_33_61/0.35)]">
        <figcaption className="text-sm text-muted">Question 4 of 10, SQL</figcaption>
        <p className="mt-2 font-semibold">{sample.prompt}</p>
        <ol className="mt-4 space-y-2">
          {sample.options.map((o, i) => (
            <li
              key={o}
              className={`rounded-md border px-3 py-2 text-sm ${
                i === sample.picked ? "border-ink/30 bg-marker/70" : "border-line"
              }`}
            >
              {o}
            </li>
          ))}
        </ol>
        <div className="absolute -right-4 -bottom-10 rotate-[-6deg] sm:-right-8">
          <ScoreMark score={85} passed size="lg" />
        </div>
      </figure>

      <section className="md:col-span-2 mt-10 grid gap-8 border-t border-line pt-10 sm:grid-cols-3">
        <div>
          <h2 className="text-lg font-bold">For recruiters</h2>
          <p className="mt-1 text-muted">
            Generate, edit and publish a test in minutes. Every question has a stored correct
            answer and a short explanation you can check.
          </p>
        </div>
        <div>
          <h2 className="text-lg font-bold">For candidates</h2>
          <p className="mt-1 text-muted">
            One link, no setup. Answers save as you go, and you get written feedback on what to
            study next.
          </p>
        </div>
        <div>
          <h2 className="text-lg font-bold">Fair marking</h2>
          <p className="mt-1 text-muted">
            Scores come from the answer key, not from an AI guess, so two candidates with the same
            answers always get the same score.
          </p>
        </div>
      </section>
    </div>
  );
}
