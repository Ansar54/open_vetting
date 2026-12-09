import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-pencil text-white hover:bg-pencil-dark disabled:bg-pencil/50",
  secondary: "border border-line bg-sheet text-ink hover:border-ink/40 disabled:text-muted",
  ghost: "text-pencil hover:bg-pencil/5 disabled:text-muted",
  danger: "border border-fail/30 bg-sheet text-fail hover:bg-fail/5",
};

const base =
  "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed";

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
      <span className="block text-sm font-semibold">{label}</span>
      {hint && <span className="block text-sm text-muted">{hint}</span>}
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

export const inputClass =
  "w-full rounded-md border border-line bg-sheet px-3 py-2 text-ink placeholder:text-muted/70 focus:border-pencil focus:outline-none focus:ring-2 focus:ring-pencil/20";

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
    <p role="alert" className="rounded-md border border-fail/30 bg-fail/5 px-3 py-2 text-sm text-fail">
      {children}
    </p>
  );
}

export function Sheet({ className = "", ...props }: ComponentProps<"section">) {
  return (
    <section
      className={`rounded-lg border border-line bg-sheet p-6 sm:p-8 ${className}`}
      {...props}
    />
  );
}

export function StatusPill({ status }: { status: "draft" | "published" | "closed" }) {
  const styles = {
    draft: "border-line text-muted",
    published: "border-pass/30 bg-pass/5 text-pass",
    closed: "border-ink/20 text-ink/70",
  }[status];
  const label = { draft: "Draft", published: "Accepting candidates", closed: "Closed" }[status];
  return <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles}`}>{label}</span>;
}

export function Loading({ label = "Loading" }: { label?: string }) {
  return (
    <p className="py-16 text-center text-muted" aria-live="polite">
      {label}…
    </p>
  );
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}
