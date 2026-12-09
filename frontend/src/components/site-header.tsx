"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { homeFor, useSession } from "@/lib/session";

export function SiteHeader() {
  const { user, logout } = useSession();
  const router = useRouter();

  return (
    <header className="border-b border-line bg-sheet">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
        <Link href={user ? homeFor(user) : "/"} className="flex items-center gap-2.5">
          <Image src="/logo.png" alt="" width={28} height={28} className="rounded" />
          <span className="font-display text-lg font-bold">Open Vetting</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          {user === undefined ? null : user ? (
            <>
              <span className="hidden text-muted sm:inline">
                {user.full_name} ({user.role === "recruiter" ? "Recruiter" : "Candidate"})
              </span>
              <button
                className="font-semibold text-pencil hover:underline"
                onClick={async () => {
                  await logout();
                  router.push("/");
                }}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="font-semibold text-pencil hover:underline">
                Sign in
              </Link>
              <Link
                href="/signup"
                className="rounded-md bg-pencil px-3 py-1.5 font-semibold text-white hover:bg-pencil-dark"
              >
                Create account
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
