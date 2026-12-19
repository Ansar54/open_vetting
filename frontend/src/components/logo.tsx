import Link from "next/link";

/** Brand mark: a shield with a tick, for "vetted". */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id="ov-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#4338ca" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#ov-g)" />
      <path
        d="M16 6.5 24 9.5v6.2c0 4.9-3.3 8.4-8 9.8-4.7-1.4-8-4.9-8-9.8V9.5l8-3Z"
        fill="none"
        stroke="#fff"
        strokeOpacity=".9"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="m12.2 16.2 2.6 2.6 5-5.2" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ href = "/", dark = false }: { href?: string; dark?: boolean }) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="Open Vetting home">
      <LogoMark />
      <span className={`text-[1.05rem] font-semibold tracking-tight ${dark ? "text-white" : "text-ink"}`}>
        Open Vetting
      </span>
    </Link>
  );
}
