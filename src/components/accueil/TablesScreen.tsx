// src/components/accueil/TablesScreen.tsx
"use client";

import { useMemo, useState } from "react";
import { cn } from "@/components/my-ui/lib/utils";
import type { AccueilDb } from "@/lib/accueil/store";
import { BackButton, Bar, Chip, chipRow, tableLabel } from "./ui";

type State = "over" | "full" | "almost" | "room";
type Fill = {
  id: string;
  name: string;
  capacity: number;
  /** Places attribuées à des invitations */
  assigned: number;
  /** Personnes arrivées */
  arrived: number;
  invitations: number;
  arrivedInvitations: number;
  /** Places de la table ; sans capacité renseignée, les places attribuées */
  seats: number;
  state: State;
};

const FILTERS = [
  { id: "all", label: "Toutes", keeps: () => true },
  { id: "full", label: "Pleines", keeps: (s: State) => s === "full" || s === "over" },
  { id: "almost", label: "Presque pleines", keeps: (s: State) => s === "almost" },
  { id: "room", label: "Avec de la place", keeps: (s: State) => s === "room" || s === "almost" },
] as const;

/** Remplissage des tables. Écran à part sur téléphone, colonne de droite sur ordinateur (sans `onBack`). */
export function TablesScreen({ db, selected, onBack, onOpenTable }: { db: AccueilDb; selected?: string | null; onBack?: () => void; onOpenTable: (id: string) => void }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");

  const fills = useMemo<Fill[]>(
    () =>
      db.tables.map((t) => {
        const rows = db.guests.filter((g) => g.tableId === t.id);
        const here = rows.filter((g) => g.checkedInAt);
        const assigned = rows.reduce((s, g) => s + g.places, 0);
        const arrived = here.reduce((s, g) => s + g.places, 0);
        const seats = t.capacity > 0 ? t.capacity : assigned;
        const state: State = seats > 0 && arrived > seats ? "over" : seats > 0 && arrived === seats ? "full" : seats > 0 && arrived / seats >= 0.8 ? "almost" : "room";
        return { id: t.id, name: t.name, capacity: t.capacity, assigned, arrived, invitations: rows.length, arrivedInvitations: here.length, seats, state };
      }),
    [db.guests, db.tables],
  );
  const countOf = (id: string) => fills.filter((t) => FILTERS.find((f) => f.id === id)!.keeps(t.state)).length;
  const shown = fills.filter((t) => FILTERS.find((f) => f.id === filter)!.keeps(t.state));

  return (
    <div className="flex flex-col gap-2.5">
      <header className="flex items-center">
        {onBack && <BackButton onClick={onBack} />}
        <div className="min-w-0">
          <h2 className="m-0 text-xl font-semibold leading-7">Tables par places</h2>
          <p className="m-0 text-[13px] text-muted">
            {countOf("full")} pleine(s) · {countOf("almost")} presque pleine(s) · {countOf("room")} avec de la place
          </p>
        </div>
      </header>
      <div className={chipRow}>
        {FILTERS.map((f) => (
          <Chip key={f.id} on={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label} ({countOf(f.id)})
          </Chip>
        ))}
      </div>
      {shown.length === 0 && <p className="m-0 py-6 text-center text-[15px] text-muted">Aucune table dans ce filtre</p>}
      <div className="grid gap-2.5 md:grid-cols-2 2xl:grid-cols-3">
        {shown.map((t) => (
          <TableCard key={t.id} t={t} selected={selected === t.id} onClick={() => onOpenTable(t.id)} />
        ))}
      </div>
    </div>
  );
}

function TableCard({ t, selected, onClick }: { t: Fill; selected: boolean; onClick: () => void }) {
  const free = `${t.seats - t.arrived} place(s) libre(s)`;
  const [label, color] = {
    over: [`Dépassée de ${t.arrived - t.seats}`, "text-bad"],
    full: ["Pleine", "text-ok"],
    almost: [free, "text-warn-ink"],
    room: [free, "text-muted"],
  }[t.state];
  const tooMany = t.capacity > 0 && t.assigned > t.capacity;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex cursor-pointer flex-col gap-1.5 rounded-[14px] border bg-card px-3.5 py-3 text-left text-ink hover:border-accent",
        t.state === "over" ? "border-bad" : selected ? "border-accent" : "border-line",
        selected && "bg-accent-100",
      )}
    >
      <span className="flex w-full items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-base font-semibold">{tableLabel(t.name)}</span>
        <span className={cn("flex-none text-sm font-semibold", color)}>{label}</span>
      </span>
      <span className="text-sm">
        {t.arrived} / {t.seats} arrivés · {t.arrivedInvitations} / {t.invitations} invitations
      </span>
      <span className={cn("text-[13px]", tooMany ? "text-bad" : "text-muted")}>
        {t.capacity <= 0
          ? `Capacité non renseignée : ${t.assigned} place(s) attribuée(s)`
          : tooMany
            ? `${t.assigned} places attribuées pour ${t.capacity} : ${t.assigned - t.capacity} de trop`
            : `${t.assigned} / ${t.capacity} places attribuées`}
      </span>
      <Bar ratio={t.seats ? t.arrived / t.seats : 0} color={t.state === "over" ? "bg-bad" : t.state === "full" ? "bg-ok" : "bg-accent"} label={`Remplissage de ${tableLabel(t.name)}`} />
    </button>
  );
}
