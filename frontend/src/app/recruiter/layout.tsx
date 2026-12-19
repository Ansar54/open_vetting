"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ClipboardList,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Plus,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { RequireRole } from "@/components/require-role";
import { Avatar } from "@/components/ui";
import { useSession } from "@/lib/session";
import type { Me } from "@/lib/types";

const nav = [
  { href: "/recruiter", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/recruiter/tests", label: "Tests", icon: ClipboardList, also: ["/recruiter/a", "/recruiter/new"] },
  { href: "/recruiter/candidates", label: "Candidates", icon: Users },
  { href: "/recruiter/library", label: "Question library", icon: Library },
  { href: "/recruiter/team", label: "Team", icon: UsersRound },
];

function Sidebar({ user, onNavigate }: { user: Me; onNavigate?: () => void }) {
  const path = usePathname();
  const router = useRouter();
  const { logout } = useSession();
  const active = (n: (typeof nav)[number]) =>
    n.exact
      ? path === n.href
      : path.startsWith(n.href) || (n.also ?? []).some((p) => path.startsWith(p));

  return (
    <div className="flex h-full flex-col bg-night text-slate-300">
      <div className="flex h-16 items-center px-5">
        <Logo href="/recruiter" dark />
      </div>

      <div className="mx-3 mb-4 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5">
        <p className="text-[0.7rem] font-medium tracking-wider text-slate-500 uppercase">Workspace</p>
        <p className="truncate text-sm font-medium text-white">{user.org_name}</p>
      </div>

      <div className="px-3">
        <Link
          href="/recruiter/new"
          onClick={onNavigate}
          className="mb-4 flex items-center justify-center gap-2 rounded-lg bg-pencil px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-pencil-dark"
        >
          <Plus className="h-4 w-4" aria-hidden /> New test
        </Link>
      </div>

      <nav aria-label="Workspace" className="flex-1 px-3">
        <ul className="space-y-0.5">
          {nav.map((n) => {
            const on = active(n);
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  onClick={onNavigate}
                  aria-current={on ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    on ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <n.icon className={`h-[18px] w-[18px] ${on ? "text-indigo-300" : ""}`} aria-hidden />
                  {n.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <Avatar name={user.full_name} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user.full_name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <button
            title="Sign out"
            aria-label="Sign out"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            onClick={async () => {
              await logout();
              router.push("/");
            }}
          >
            <LogOut className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}

function Shell({ user, children }: { user: Me; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <Sidebar user={user} />
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal aria-label="Navigation">
          <div className="absolute inset-0 bg-night/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72">
            <Sidebar user={user} onNavigate={() => setOpen(false)} />
          </div>
          <button
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
            className="absolute top-4 left-[19rem] rounded-lg p-1.5 text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-white/80 px-5 backdrop-blur-md lg:hidden">
          <button aria-label="Open navigation" onClick={() => setOpen(true)} className="-ml-1 rounded-lg p-1.5 hover:bg-paper">
            <Menu className="h-5 w-5" />
          </button>
          <Logo href="/recruiter" />
        </header>
        <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function RecruiterLayout({ children }: LayoutProps<"/recruiter">) {
  return (
    <RequireRole role="recruiter">{(user) => <Shell user={user}>{children}</Shell>}</RequireRole>
  );
}
