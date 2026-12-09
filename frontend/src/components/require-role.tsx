"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { Role, User } from "@/lib/types";
import { homeFor, useSession } from "@/lib/session";
import { Loading } from "./ui";

/** Client-side gate. The API enforces roles; this only routes people to the right place. */
export function RequireRole({
  role,
  children,
}: {
  role: Role;
  children: (user: User) => React.ReactNode;
}) {
  const { user } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (user === null) router.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    else if (user && user.role !== role) router.replace(homeFor(user));
  }, [user, role, router]);

  if (!user || user.role !== role) return <Loading />;
  return <>{children(user)}</>;
}
