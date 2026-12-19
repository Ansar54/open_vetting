"use client";

import { useState } from "react";
import { Button, ErrorNote, Input, Loading, PageTitle, Select, Sheet } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useSession } from "@/lib/session";
import type { OrgRole, Team, TeamInvite } from "@/lib/types";
import { useData } from "@/lib/use-data";

const roleLabel: Record<OrgRole, string> = { owner: "Owner", admin: "Admin", member: "Member" };

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      variant="secondary"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 2000);
      }}
    >
      {done ? "Copied" : "Copy invite link"}
    </Button>
  );
}

export default function TeamPage() {
  const { user, refresh } = useSession();
  const { data: team, setData, error, reload } = useData<Team>("/team");
  const [actionError, setActionError] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<OrgRole>("member");
  const [created, setCreated] = useState<TeamInvite | null>(null);
  const [name, setName] = useState<string | null>(null);

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!team || !user) return <Loading />;
  const isAdmin = user.org_role === "owner" || user.org_role === "admin";
  const link = (token: string) => `${window.location.origin}/join/${token}`;

  async function run(fn: () => Promise<void>) {
    setActionError("");
    try {
      await fn();
    } catch (e) {
      setActionError(errorText(e));
    }
  }

  return (
    <>
      <PageTitle title="Team" description="Invite colleagues to review candidates and manage tests together." />
      <ErrorNote>{actionError}</ErrorNote>

      <Sheet className="mb-6 !p-5">
        <h2 className="mb-3 text-lg font-semibold">Company name</h2>
        {isAdmin ? (
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                setData(await api<Team>("/team", { method: "PATCH", json: { name: name ?? team.org_name } }));
                setName(null);
                await refresh();
              });
            }}
          >
            <Input
              aria-label="Company name"
              value={name ?? team.org_name}
              onChange={(e) => setName(e.target.value)}
              className="max-w-sm"
            />
            <Button type="submit" variant="secondary" disabled={name === null || name === team.org_name}>
              Save
            </Button>
          </form>
        ) : (
          <p>{team.org_name}</p>
        )}
      </Sheet>

      <Sheet className="mb-6 !p-0">
        <h2 className="px-5 pt-5 pb-3 text-lg font-semibold">Members</h2>
        <ul className="divide-y divide-line border-t border-line">
          {team.members.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {m.full_name}
                  {m.id === user.id && <span className="font-normal text-muted"> (you)</span>}
                </p>
                <p className="truncate text-sm text-muted">{m.email}, joined {formatDate(m.created_at)}</p>
              </div>
              {isAdmin && m.org_role !== "owner" && m.id !== user.id ? (
                <>
                  <Select
                    aria-label={`Role for ${m.full_name}`}
                    value={m.org_role}
                    className="!w-auto"
                    onChange={(e) =>
                      run(async () => {
                        await api(`/team/members/${m.id}`, {
                          method: "PATCH",
                          json: { org_role: e.target.value },
                        });
                        await reload();
                      })
                    }
                  >
                    <option value="admin">Admin</option>
                    <option value="member">Member</option>
                  </Select>
                  <Button
                    variant="ghost"
                    className="!text-fail"
                    onClick={() =>
                      confirm(`Remove ${m.full_name} from the team?`) &&
                      run(async () => {
                        await api(`/team/members/${m.id}`, { method: "DELETE" });
                        await reload();
                      })
                    }
                  >
                    Remove
                  </Button>
                </>
              ) : (
                <span className="text-sm font-semibold text-muted">{roleLabel[m.org_role]}</span>
              )}
            </li>
          ))}
        </ul>
      </Sheet>

      {isAdmin && (
        <Sheet className="!p-5">
          <h2 className="text-lg font-semibold">Invite a teammate</h2>
          <p className="mb-4 text-sm text-muted">
            They get a link to create their account and join this team. Links work once and
            expire after 7 days. Admins can invite people and manage the team.
          </p>
          <form
            className="grid gap-2 sm:grid-cols-[1fr_auto_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                const inv = await api<TeamInvite>("/team/invites", {
                  method: "POST",
                  json: { email, org_role: role },
                });
                setCreated(inv);
                setEmail("");
                await reload();
              });
            }}
          >
            <Input
              type="email"
              required
              placeholder="teammate@company.com"
              aria-label="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value as OrgRole)}>
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </Select>
            <Button type="submit">Create invite</Button>
          </form>
          {created && (
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg bg-paper p-3">
              <span className="text-sm">
                Invite for <strong>{created.email}</strong> is ready. Send them this link:
              </span>
              <CopyButton text={link(created.token)} />
            </div>
          )}
          {team.invites.length > 0 && (
            <>
              <h3 className="mt-6 mb-2 font-semibold">Pending invites</h3>
              <ul className="divide-y divide-line text-sm">
                {team.invites.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center gap-3 py-2">
                    <span className="flex-1">
                      {i.email} ({roleLabel[i.org_role]}), expires {formatDate(i.expires_at)}
                    </span>
                    <CopyButton text={link(i.token)} />
                    <Button
                      variant="ghost"
                      className="!text-fail"
                      onClick={() =>
                        run(async () => {
                          await api(`/team/invites/${i.id}`, { method: "DELETE" });
                          await reload();
                        })
                      }
                    >
                      Revoke
                    </Button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Sheet>
      )}
    </>
  );
}
