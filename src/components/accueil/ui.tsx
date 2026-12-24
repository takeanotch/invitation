// src/components/accueil/ui.tsx
"use client";

import { Icon, type IconName } from "@/components/my-ui/icon";
import { cn } from "@/components/my-ui/lib/utils";

/* Icônes de l'app qui n'existent pas dans le kit my-ui (même trait). */
const EXTRA = {
  heart: "M12 20s-8-4.8-8-10.5A4.5 4.5 0 0112 7a4.5 4.5 0 018 2.5C20 15.2 12 20 12 20z",
  filter: "M4 5h16l-6.5 8v6l-3-1.5V13z",
  scan: "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8h3v3H8zM13 8h3v3h-3zM8 13h3v3H8zM13 13h1.5v1.5M16 16h.01",
  chart: "M4 5h16v14H4zM4 10h16M10 10v9M15 10v9",
  login: "M14 4h5v16h-5M4 12h10M10 8l4 4-4 4",
} as const;
export type AccueilIcon = IconName | `x-${keyof typeof EXTRA}`;

export function AIcon({ name, size = 24, className }: { name: AccueilIcon; size?: number; className?: string }) {
  if (!name.startsWith("x-")) return <Icon name={name as IconName} size={size} className={className} />;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("flex-none", className)}>
      <path d={EXTRA[name.slice(2) as keyof typeof EXTRA]} />
    </svg>
  );
}

export function RoundButton({ icon, label, onClick, className }: { icon: AccueilIcon; label: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn("inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-full border border-line bg-card text-ink hover:bg-soft", className)}
    >
      <AIcon name={icon} size={22} />
    </button>
  );
}

export function BackButton({ onClick, label = "Retour" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="-ml-2 inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-ink hover:bg-soft">
      <Icon name="left" size={24} />
    </button>
  );
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "h-10 flex-none cursor-pointer whitespace-nowrap rounded-full border px-3.5 text-sm font-medium",
        on ? "border-accent bg-accent text-on-accent" : "border-line bg-card text-ink hover:bg-soft",
      )}
    >
      {children}
    </button>
  );
}
/** Rangée de filtres : défile au doigt sur téléphone, passe à la ligne sur ordinateur. */
export const chipRow = "flex gap-1.5 overflow-x-auto [scrollbar-width:none] max-lg:-mx-[18px] max-lg:px-[18px] lg:flex-wrap";

export function Bar({ ratio, color = "bg-accent", label, className }: { ratio: number; color?: string; label: string; className?: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className={cn("h-2 w-full overflow-hidden rounded-full bg-soft", className)}>
      <div className={cn("h-full rounded-full transition-[width] duration-300", color)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Notice({ tone = "warn", children }: { tone?: "warn" | "accent"; children: React.ReactNode }) {
  return (
    <p role="status" className={cn("m-0 rounded-xl px-3.5 py-2.5 text-sm leading-5", tone === "warn" ? "bg-warn-bg text-warn-ink" : "bg-accent-100 text-ink")}>
      {children}
    </p>
  );
}

export const tableLabel = (name: string) => (/^table\b/i.test(name.trim()) ? name.trim() : `Table ${name.trim()}`);
