"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { homeFor, useSession } from "@/lib/session";
import { Avatar } from "./ui";
import { Logo } from "./logo";

const marketingLinks = [
  ["Features", "/#features"],
  ["How it works", "/#how"],
  ["Engineering", "/#engineering"],
] as const;

export function SiteHeader({ marketing = false }: { marketing?: boolean }) {
  const { user, logout } = useSession();
  const router = useRouter();

  return (
    <header
      className={`sticky top-0 z-40 border-b ${
        marketing ? "border-line/70 bg-white/75 backdrop-blur-md" : "border-line bg-white"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex items-center gap-10">
          <Logo href={user ? homeFor(user) : "/"} />
          {marketing && (
            <nav className="hidden items-center gap-7 text-sm font-medium text-muted md:flex">
              {marketingLinks.map(([label, href]) => (
                <Link key={href} href={href} className="transition-colors hover:text-ink">
                  {label}
                </Link>
              ))}
            </nav>
          )}
        </div>
        <nav className="flex items-center gap-3 text-sm">
          {user === undefined ? null : user ? (
            <>
              {marketing && (
                <Link
                  href={homeFor(user)}
                  className="rounded-lg bg-ink px-3.5 py-2 font-medium text-white hover:bg-ink/85"
                >
                  Open workspace
                </Link>
              )}
              <span className="hidden items-center gap-2 sm:flex">
                <Avatar name={user.full_name} size="sm" />
                <span className="font-medium">{user.full_name}</span>
              </span>
              <button
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 font-medium text-muted hover:bg-paper hover:text-ink"
                onClick={async () => {
                  await logout();
                  router.push("/");
                }}
              >
                <LogOut className="h-4 w-4" aria-hidden />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-3 py-2 font-medium text-muted hover:text-ink">
                Sign in
              </Link>
              <Link
                href="/signup?role=recruiter"
                className="rounded-lg bg-ink px-3.5 py-2 font-medium text-white shadow-sm hover:bg-ink/85"
              >
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
