"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** Picks the page chrome: marketing, auth, the recruiter app shell, or the plain candidate frame. */
export function AppFrame({ children }: { children: ReactNode }) {
  const path = usePathname();

  // The recruiter workspace and the auth pages draw their own full-screen layouts.
  if (path.startsWith("/recruiter") || path === "/login" || path === "/signup") return <>{children}</>;

  if (path === "/")
    return (
      <>
        <SiteHeader marketing />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </>
    );

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-8">{children}</main>
    </>
  );
}
