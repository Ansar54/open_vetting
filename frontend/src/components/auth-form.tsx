"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BarChart3, Briefcase, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import { api, errorText } from "@/lib/api";
import { homeFor, useSession } from "@/lib/session";
import type { Me, Role } from "@/lib/types";
import { Logo } from "./logo";
import { Button, ErrorNote, Field, Input } from "./ui";

function safeNext(next: string | null): string | null {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

const points = [
  {
    icon: Sparkles,
    title: "AI-drafted, human-reviewed",
    body: "Gemini writes role-specific questions with an answer key. Your team approves every one.",
  },
  {
    icon: ShieldCheck,
    title: "Fair, deterministic scoring",
    body: "Answers are marked against the stored key on the server, never guessed by a model.",
  },
  {
    icon: BarChart3,
    title: "Decide with data",
    body: "A shared pipeline, per-skill analytics and integrity signals for every candidate.",
  },
];

export function AuthForm({
  mode,
  nextParam,
  roleParam,
}: {
  mode: "login" | "signup";
  nextParam?: string;
  roleParam?: string;
}) {
  const router = useRouter();
  const { setUser } = useSession();
  const next = safeNext(nextParam ?? null);
  const [role, setRole] = useState<Role>(roleParam === "recruiter" ? "recruiter" : "candidate");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const res = await api<{ user: Me }>(mode === "login" ? "/auth/login" : "/auth/signup", {
        method: "POST",
        json:
          mode === "login"
            ? { email: form.get("email"), password: form.get("password") }
            : {
                email: form.get("email"),
                password: form.get("password"),
                full_name: form.get("full_name"),
                role,
                ...(role === "recruiter" ? { company_name: form.get("company_name") } : {}),
              },
      });
      setUser(res.user);
      router.push(next ?? homeFor(res.user));
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  const switchHref = `${mode === "login" ? "/signup" : "/login"}${next ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-2xl font-semibold sm:text-3xl">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {mode === "login"
              ? "Sign in to your workspace or continue a test."
              : "Start hiring with better signal, or take a test you were invited to."}
          </p>

          <form onSubmit={onSubmit} className="mt-8 space-y-5">
            {mode === "signup" && (
              <>
                <fieldset>
                  <legend className="text-sm font-medium">I am</legend>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {(
                      [
                        ["candidate", "Taking a test", GraduationCap],
                        ["recruiter", "Hiring", Briefcase],
                      ] as const
                    ).map(([value, label, Icon]) => (
                      <label
                        key={value}
                        className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                          role === value
                            ? "border-pencil bg-pencil/5 text-pencil ring-4 ring-pencil/10"
                            : "border-line bg-sheet text-muted hover:text-ink"
                        }`}
                      >
                        <input
                          type="radio"
                          name="role"
                          value={value}
                          checked={role === value}
                          onChange={() => setRole(value)}
                          className="sr-only"
                        />
                        <Icon className="h-4 w-4" aria-hidden />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <Field label="Full name">
                  <Input name="full_name" required maxLength={200} autoComplete="name" placeholder="Jane Doe" />
                </Field>
                {role === "recruiter" && (
                  <Field label="Company" hint="Your team's workspace. You can invite teammates later.">
                    <Input name="company_name" required maxLength={200} autoComplete="organization" placeholder="Acme Inc." />
                  </Field>
                )}
              </>
            )}
            <Field label="Email">
              <Input name="email" type="email" required autoComplete="email" placeholder="you@company.com" />
            </Field>
            <Field label="Password" hint={mode === "signup" ? "At least 8 characters" : undefined}>
              <Input
                name="password"
                type="password"
                required
                minLength={mode === "signup" ? 8 : undefined}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                placeholder="••••••••"
              />
            </Field>
            <ErrorNote>{error}</ErrorNote>
            <Button type="submit" disabled={busy} className="w-full !py-2.5">
              {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            {mode === "login" ? "New to Open Vetting? " : "Already have an account? "}
            <Link href={switchHref} className="font-medium text-pencil hover:text-pencil-dark">
              {mode === "login" ? "Create an account" : "Sign in"}
            </Link>
          </p>
        </div>
      </div>

      <aside className="relative hidden overflow-hidden bg-night lg:flex lg:flex-col lg:justify-center lg:px-16">
        <div className="absolute inset-0 opacity-60 [background:radial-gradient(60%_50%_at_70%_20%,rgb(99_102_241/0.45),transparent),radial-gradient(50%_40%_at_10%_90%,rgb(14_165_233/0.25),transparent)]" />
        <div className="relative max-w-md">
          <p className="text-sm font-medium text-indigo-300">Skills assessments for hiring teams</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            Hire on evidence, not on gut feel.
          </h2>
          <ul className="mt-10 space-y-7">
            {points.map((p) => (
              <li key={p.title} className="flex gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white/10 text-indigo-200 ring-1 ring-white/15">
                  <p.icon className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="font-medium text-white">{p.title}</p>
                  <p className="mt-1 text-sm text-slate-400">{p.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
