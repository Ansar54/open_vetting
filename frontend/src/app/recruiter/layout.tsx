"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { RequireRole } from "@/components/require-role";

const nav = [
  { href: "/recruiter", label: "Dashboard", exact: true },
  { href: "/recruiter/tests", label: "Tests", also: ["/recruiter/a", "/recruiter/new"] },
  { href: "/recruiter/candidates", label: "Candidates" },
  { href: "/recruiter/library", label: "Question library" },
  { href: "/recruiter/team", label: "Team" },
];

function Nav() {
  const path = usePathname();
  const active = (n: (typeof nav)[number]) =>
    n.exact
      ? path === n.href
      : path.startsWith(n.href) || (n.also ?? []).some((p) => path.startsWith(p));
  return (
    <nav aria-label="Workspace" className="-mx-5 mb-8 overflow-x-auto px-5 lg:mx-0 lg:mb-0 lg:px-0">
      <ul className="flex gap-1 lg:sticky lg:top-6 lg:flex-col">
        {nav.map((n) => (
          <li key={n.href}>
            <Link
              href={n.href}
              aria-current={active(n) ? "page" : undefined}
              className={`block whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold ${
                active(n) ? "bg-pencil/10 text-pencil" : "text-muted hover:bg-sheet hover:text-ink"
              }`}
            >
              {n.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function RecruiterLayout({ children }: LayoutProps<"/recruiter">) {
  return (
    <RequireRole role="recruiter">
      {(user) => (
        <div className="lg:grid lg:grid-cols-[11rem_1fr] lg:gap-10">
          <div>
            <p className="mb-3 hidden truncate px-3 text-xs text-muted lg:block">{user.org_name}</p>
            <Nav />
          </div>
          <div className="min-w-0">{children}</div>
        </div>
      )}
    </RequireRole>
  );
}
