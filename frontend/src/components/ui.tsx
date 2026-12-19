import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "dark";

const variants: Record<Variant, string> = {
  primary:
    "bg-pencil text-white shadow-sm shadow-pencil/20 hover:bg-pencil-dark disabled:bg-pencil/50 disabled:shadow-none",
  dark: "bg-ink text-white shadow-sm hover:bg-ink/85 disabled:bg-ink/50",
  secondary:
    "border border-line bg-sheet text-ink shadow-[var(--shadow-card)] hover:bg-paper disabled:text-muted",
  ghost: "text-pencil hover:bg-pencil/5 disabled:text-muted",
  danger: "border border-fail/25 bg-sheet text-fail hover:bg-fail/5",
};

const base =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-ink">{label}</span>
      {hint && <span className="block text-[0.8rem] text-muted">{hint}</span>}
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

export const inputClass =
  "w-full rounded-lg border border-line bg-sheet px-3 py-2 text-sm text-ink shadow-[var(--shadow-card)] placeholder:text-muted/70 focus:border-pencil focus:outline-none focus:ring-4 focus:ring-pencil/10";

export function Input(props: ComponentProps<"input">) {
  return <input {...props} className={`${inputClass} ${props.className ?? ""}`} />;
}

export function Textarea(props: ComponentProps<"textarea">) {
  return <textarea {...props} className={`${inputClass} ${props.className ?? ""}`} />;
}

export function Select(props: ComponentProps<"select">) {
  return <select {...props} className={`${inputClass} ${props.className ?? ""}`} />;
}

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-lg border border-fail/20 bg-fail/5 px-3 py-2 text-sm text-fail">
      {children}
    </p>
  );
}

export function Sheet({ className = "", ...props }: ComponentProps<"section">) {
  return (
    <section
      className={`rounded-xl border border-line bg-sheet p-6 shadow-[var(--shadow-card)] sm:p-7 ${className}`}
      {...props}
    />
  );
}

/** Card header row: title, optional description and an action on the right. */
export function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div>
        <h2 className="text-[0.95rem] font-semibold tracking-tight">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatusPill({ status }: { status: "draft" | "published" | "closed" }) {
  const styles = {
    draft: "bg-slate-100 text-slate-600 ring-slate-500/15",
    published: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    closed: "bg-slate-100 text-slate-500 ring-slate-500/15",
  }[status];
  const dot = { draft: "bg-slate-400", published: "bg-emerald-500", closed: "bg-slate-400" }[status];
  const label = { draft: "Draft", published: "Live", closed: "Closed" }[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${styles}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden />
      {label}
    </span>
  );
}

const avatarColours = [
  "bg-indigo-100 text-indigo-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-800",
  "bg-sky-100 text-sky-700",
  "bg-rose-100 text-rose-700",
  "bg-violet-100 text-violet-700",
];

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  const hash = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return (
    <span
      aria-hidden
      className={`inline-grid shrink-0 place-items-center rounded-full font-semibold ${
        avatarColours[hash % avatarColours.length]
      } ${size === "sm" ? "h-7 w-7 text-[0.7rem]" : "h-9 w-9 text-xs"}`}
    >
      {initials || "?"}
    </span>
  );
}

export function Loading({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-20 text-sm text-muted" aria-live="polite">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-pencil" aria-hidden />
      {label}…
    </div>
  );
}

export function PageTitle({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold sm:text-[1.75rem]">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon?: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-sheet px-6 py-16 text-center">
      {icon && (
        <div className="mx-auto mb-4 grid h-11 w-11 place-items-center rounded-xl bg-pencil/10 text-pencil">{icon}</div>
      )}
      <h2 className="text-base font-semibold">{title}</h2>
      {children && <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
