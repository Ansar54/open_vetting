"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorText } from "@/lib/api";
import { homeFor, useSession } from "@/lib/session";
import type { Me, Role } from "@/lib/types";
import { Button, ErrorNote, Field, Input, Sheet } from "./ui";

function safeNext(next: string | null): string | null {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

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
    <div className="mx-auto max-w-md">
      <h1 className="mb-6 text-3xl font-bold">
        {mode === "login" ? "Sign in" : "Create your account"}
      </h1>
      <Sheet>
        <form onSubmit={onSubmit} className="space-y-5">
          {mode === "signup" && (
            <>
              <fieldset>
                <legend className="text-sm font-semibold">I am</legend>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(
                    [
                      ["candidate", "Taking a test"],
                      ["recruiter", "Hiring"],
                    ] as const
                  ).map(([value, label]) => (
                    <label
                      key={value}
                      className={`cursor-pointer rounded-md border px-3 py-2 text-center text-sm font-semibold ${
                        role === value ? "border-pencil bg-pencil/5 text-pencil" : "border-line"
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
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <Field label="Full name">
                <Input name="full_name" required maxLength={200} autoComplete="name" />
              </Field>
              {role === "recruiter" && (
                <Field label="Company" hint="Your team's workspace. You can invite teammates later.">
                  <Input name="company_name" required maxLength={200} autoComplete="organization" />
                </Field>
              )}
            </>
          )}
          <Field label="Email">
            <Input name="email" type="email" required autoComplete="email" />
          </Field>
          <Field label="Password" hint={mode === "signup" ? "At least 8 characters" : undefined}>
            <Input
              name="password"
              type="password"
              required
              minLength={mode === "signup" ? 8 : undefined}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
          </Field>
          <ErrorNote>{error}</ErrorNote>
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          </Button>
        </form>
      </Sheet>
      <p className="mt-4 text-center text-sm text-muted">
        {mode === "login" ? "New here? " : "Already have an account? "}
        <Link href={switchHref} className="font-semibold text-pencil hover:underline">
          {mode === "login" ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </div>
  );
}
