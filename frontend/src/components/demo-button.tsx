"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorText } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { Me } from "@/lib/types";
import { Button } from "./ui";

export function DemoButton({
  variant = "secondary",
  className = "",
  label = "Explore the live demo",
}: {
  variant?: "primary" | "secondary" | "dark";
  className?: string;
  label?: string;
}) {
  const router = useRouter();
  const { setUser } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <span className="inline-flex flex-col">
      <Button
        variant={variant}
        className={className}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const res = await api<{ user: Me }>("/auth/demo", { method: "POST" });
            setUser(res.user);
            router.push("/recruiter");
          } catch (e) {
            setError(errorText(e) === "Demo is not enabled" ? "The demo isn't enabled on this server." : errorText(e));
            setBusy(false);
          }
        }}
      >
        {busy ? "Opening demo…" : label}
      </Button>
      {error && <span className="mt-1 text-xs text-fail">{error}</span>}
    </span>
  );
}
