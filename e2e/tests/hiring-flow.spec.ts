import { expect, test } from "@playwright/test";

const unique = Date.now().toString(36);

test("recruiter publishes a test, candidate takes it, recruiter reviews", async ({ browser }) => {
  // Recruiter
  const rec = await (await browser.newContext()).newPage();
  await rec.goto("/signup?role=recruiter");
  await rec.getByLabel("Full name").fill("Rae Recruiter");
  await rec.getByLabel("Company").fill(`Acme ${unique}`);
  await rec.getByLabel("Email").fill(`rae-${unique}@example.com`);
  await rec.getByLabel("Password").fill("password123");
  await rec.getByRole("button", { name: "Create account" }).click();
  await expect(rec).toHaveURL(/\/recruiter$/);

  await rec.getByRole("link", { name: "Create a test" }).first().click();
  await rec.getByLabel("Test name").fill("Backend screen");
  await rec.getByLabel("Role").fill("Backend Engineer");
  await rec.getByLabel("Skills to test").fill("Python, SQL");
  await rec.getByLabel("Number of questions").fill("4");
  await rec.getByRole("button", { name: "Create and write questions" }).click();
  await expect(rec.getByText("Questions (4)")).toBeVisible();

  await rec.getByRole("button", { name: "Publish" }).click();
  const link = await rec.locator("code").first().textContent();
  expect(link).toContain("/take/");

  // Candidate
  const cand = await (await browser.newContext()).newPage();
  cand.on("dialog", (d) => d.accept());
  await cand.goto(link!);
  await cand.getByRole("link", { name: "Create an account to start" }).click();
  await cand.getByLabel("Full name").fill("Cam Candidate");
  await cand.getByLabel("Email").fill(`cam-${unique}@example.com`);
  await cand.getByLabel("Password").fill("password123");
  await cand.getByRole("button", { name: "Create account" }).click();
  await cand.getByRole("button", { name: "Start the test" }).click();

  for (let i = 0; i < 4; i++) {
    // The offline generator labels its correct option "The correct approach for …".
    await cand.getByText(/The correct approach for/).click();
    await expect(cand.getByText("Saved", { exact: true })).toBeVisible();
    if (i < 3) await cand.getByRole("button", { name: "Next question" }).click();
  }
  await cand.getByRole("button", { name: "Submit test" }).click();
  await expect(cand.getByText("4 of 4 correct")).toBeVisible();
  // The candidate never sees the answer review.
  await expect(cand.getByText("Correct answer")).toHaveCount(0);

  // Recruiter sees the result in the pipeline and moves it along
  await rec.getByRole("link", { name: "Candidates" }).click();
  await rec.getByRole("link", { name: /Cam Candidate/ }).click();
  await expect(rec.getByText("4 of 4 correct")).toBeVisible();
  await rec.getByLabel("Stage", { exact: true }).selectOption("shortlisted");
  await rec.getByLabel("Add a note").fill("Strong SQL, invite to interview.");
  await rec.getByRole("button", { name: "Add note" }).click();
  await expect(rec.getByText("Strong SQL, invite to interview.")).toBeVisible();
  await rec.reload();
  await expect(rec.getByLabel("Stage", { exact: true })).toHaveValue("shortlisted");
});
