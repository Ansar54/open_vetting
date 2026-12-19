"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Button, ErrorNote, Field, Input, Loading, Sheet } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { Me } from "@/lib/types";
import { useData } from "@/lib/use-data";

export default function JoinTeamPage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const { setUser } = useSession();
  const { data: invite, error } = useData<{ org_name: string; email: string; invited_by: string }>(
    `/team-invites/${token}`,
  );
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  if (error)
    return (
      <div className="mx-auto max-w-md text-center">
        <h1 className="text-2xl font-semibold">This invite isn&apos;t valid</h1>
        <p className="mt-2 text-muted">It may have expired or already been used. Ask your teammate for a new one.</p>
      </div>
    );
  if (!invite) return <Loading />;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setFormError("");
    try {
      const res = await api<{ user: Me }>("/auth/signup", {
        method: "POST",
        json: {
          email: invite!.email,
          full_name: f.get("full_name"),
          password: f.get("password"),
          role: "recruiter",
          team_invite_token: token,
        },
      });
      setUser(res.user);
      router.push("/recruiter");
    } catch (err) {
      setFormError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <p className="text-sm text-muted">{invite.invited_by} invited you</p>
      <h1 className="mt-1 mb-6 text-3xl font-semibold">Join {invite.org_name} on Open Vetting</h1>
      <Sheet>
        <form onSubmit={onSubmit} className="space-y-5">
          <Field label="Email">
            <Input value={invite.email} readOnly className="bg-paper" />
          </Field>
          <Field label="Full name">
            <Input name="full_name" required maxLength={200} autoComplete="name" />
          </Field>
          <Field label="Password" hint="At least 8 characters">
            <Input name="password" type="password" required minLength={8} autoComplete="new-password" />
          </Field>
          <ErrorNote>{formError}</ErrorNote>
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Joining…" : "Create account and join"}
          </Button>
        </form>
      </Sheet>
    </div>
  );
}
