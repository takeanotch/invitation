// src/components/accueil/HomeScreen.tsx
"use client";

import { useMemo } from "react";
import { Icon } from "@/components/my-ui/icon";
import { cn, norm } from "@/components/my-ui/lib/utils";
import { arrivedTime, hhmm, type AccueilDb, type Guest } from "@/lib/accueil/store";
import { AIcon, Bar, Chip, Notice, RoundButton, chipRow, tableLabel } from "./ui";
import { ScannerPanel } from "./ScannerPanel";

/** Filtre « Sans table » */
export const NO_TABLE = "__none__";

export type HomeProps = {
  db: AccueilDb;
  online: boolean;
  query: string;
  /** Moment où la recherche a changé : une arrivée plus ancienne = double entrée */
  queryAt: number;
  tableFilter: string | null;
  showFilter: boolean;
  scanning: boolean;
  onQuery: (v: string) => void;
  onToggleFilter: () => void;
  onPickTable: (id: string | null) => void;
  onToggleScan: () => void;
  onScanned: (raw: string) => void;
  onToggleArrival: (g: Guest, table: string) => void;
  onOpenTables: () => void;
  onOpenSettings: () => void;
};

const sumPlaces = (rows: Guest[]) => rows.reduce((s, g) => s + g.places, 0);

export function HomeScreen(p: HomeProps) {
  const { guests, tables } = p.db;
  const tableById = useMemo(() => new Map(tables.map((t) => [t.id, t])), [tables]);
  const nameOf = (id: string | null) => {
    if (id === null || id === NO_TABLE) return "Sans table";
    const t = tableById.get(id);
    return t ? tableLabel(t.name) : "Table réservée";
  };
  const pending = guests.filter((g) => g.dirty).length;
  const present = guests.filter((g) => g.checkedInAt);
  const presentPlaces = sumPlaces(present);
  const totalPlaces = sumPlaces(guests);

  const q = p.query.trim();
  const inFilter = (g: Guest) => p.tableFilter === null || (g.tableId ?? NO_TABLE) === p.tableFilter;
  let title: string;
  let rows: Guest[];
  let empty: string;
  if (q) {
    const nq = norm(q);
    const byCode = /^\d+$/.test(q);
    rows = guests.filter((g) => inFilter(g) && (byCode ? g.code.startsWith(q) : nq.length >= 2 && g.norm.includes(nq)));
    title = `Résultats (${rows.length})${p.tableFilter ? ` · ${nameOf(p.tableFilter)}` : ""}`;
    empty = `Aucun invité trouvé pour « ${q} »`;
  } else if (p.tableFilter) {
    rows = guests.filter(inFilter).sort((a, b) => Number(!!a.checkedInAt) - Number(!!b.checkedInAt));
    title = `${nameOf(p.tableFilter)} · ${sumPlaces(rows.filter((g) => g.checkedInAt))} / ${sumPlaces(rows)} arrivés`;
    empty = "Aucun invité à cette table";
  } else {
    rows = [...present].sort((a, b) => arrivedTime(b) - arrivedTime(a)).slice(0, 8);
    title = "Dernières arrivées";
    empty = "Personne pour l'instant";
  }

  const filterOn = p.tableFilter !== null;
  const square = "inline-flex size-14 flex-none cursor-pointer items-center justify-center rounded-[14px] border";

  return (
    <div className="flex flex-col gap-3">
      <header className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="m-0 text-[13px] text-muted">Accueil jour J</p>
          <h1 className="m-0 truncate text-lg font-semibold leading-6">{p.db.couple ? `Mariage de ${p.db.couple}` : "Invités"}</h1>
        </div>
        <span className={cn("inline-flex h-9 flex-none items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold", p.online ? "bg-ok-bg text-ok" : "bg-warn-bg text-warn-ink")}>
          <span aria-hidden="true" className="size-2 rounded-full bg-current" />
          {p.online ? "En ligne" : "Hors ligne"}
        </span>
        <RoundButton icon="settings" label="Paramètres" onClick={p.onOpenSettings} />
        <RoundButton icon="x-chart" label="Vue des tables par places" onClick={p.onOpenTables} className="lg:hidden" />
      </header>

      {p.db.expired && <Notice>Session expirée : l&apos;accueil continue hors ligne, les invités restent sur l&apos;appareil. Reconnecte-toi dans Paramètres pour synchroniser.</Notice>}
      {pending > 0 && (!p.online || !p.db.syncEnabled) && (
        <Notice>
          {p.db.syncEnabled
            ? `${pending} changement(s) en attente : envoi automatique au retour du réseau.`
            : `${pending} changement(s) gardé(s) sur cet appareil : active la synchro pour les envoyer.`}
        </Notice>
      )}

      <section aria-label="Arrivées" className="flex flex-col gap-1.5 rounded-2xl border border-line bg-card px-4 py-3">
        <div className="flex items-end justify-between gap-3">
          <span className="text-[15px] leading-7 text-muted">
            <b className="text-[22px] font-bold tabular-nums text-ink">{presentPlaces}</b> / {totalPlaces} arrivés
          </span>
          <span className="text-[13px] leading-6 text-muted">
            {present.length} / {guests.length} invitations
          </span>
        </div>
        <Bar ratio={totalPlaces ? presentPlaces / totalPlaces : 0} color="bg-ok" label="Personnes arrivées" />
      </section>

      <form
        role="search"
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          (document.activeElement as HTMLElement | null)?.blur(); // ferme le clavier du téléphone
        }}
      >
        <label className="flex h-14 min-w-0 flex-1 items-center gap-2.5 rounded-[14px] border border-line bg-card pl-3.5 pr-1.5 text-muted focus-within:border-accent">
          <Icon name="search" size={22} />
          <input
            value={p.query}
            onChange={(e) => p.onQuery(e.target.value)}
            placeholder="Code ou nom"
            aria-label="Code ou nom de l'invité"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="h-full min-w-0 flex-1 border-0 bg-transparent text-base text-ink outline-none placeholder:text-muted"
          />
          {p.query && (
            <button type="button" aria-label="Effacer" onClick={() => p.onQuery("")} className="inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-muted hover:bg-soft">
              <Icon name="x" size={20} />
            </button>
          )}
        </label>
        <button
          type="button"
          aria-label="Filtrer par table"
          aria-expanded={p.showFilter}
          onClick={p.onToggleFilter}
          className={cn(square, filterOn ? "border-accent bg-accent-100 text-accent" : "border-line bg-card text-ink")}
        >
          <AIcon name="x-filter" />
        </button>
        <button type="button" aria-label={p.scanning ? "Arrêter le scan" : "Scanner un QR code"} onClick={p.onToggleScan} className={cn(square, "border-accent bg-accent text-on-accent")}>
          <AIcon name={p.scanning ? "x" : "x-scan"} />
        </button>
      </form>

      {p.showFilter && <TableChips {...p} />}
      {p.scanning && <ScannerPanel onCode={p.onScanned} />}

      <h2 className="m-0 mt-0.5 text-[13px] font-semibold uppercase tracking-[0.5px] text-muted">{title}</h2>
      {rows.length === 0 && <p className="m-0 py-6 text-center text-[15px] text-muted">{empty}</p>}
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {rows.map((g) => (
          <GuestCard
            key={g.id}
            guest={g}
            table={nameOf(g.tableId)}
            duplicate={!!q && !!g.checkedInAt && arrivedTime(g) < p.queryAt}
            onToggle={() => p.onToggleArrival(g, nameOf(g.tableId))}
          />
        ))}
      </ul>
    </div>
  );
}

function TableChips({ db, tableFilter, onPickTable }: HomeProps) {
  // Personnes arrivées / personnes placées, par table
  const counts = useMemo(() => {
    const m = new Map<string, [number, number]>();
    for (const g of db.guests) {
      const c = m.get(g.tableId ?? NO_TABLE) ?? [0, 0];
      m.set(g.tableId ?? NO_TABLE, [c[0] + (g.checkedInAt ? g.places : 0), c[1] + g.places]);
    }
    return m;
  }, [db.guests]);
  const count = (id: string) => (counts.get(id) ?? [0, 0]).join("/");
  return (
    <div className={chipRow}>
      <Chip on={tableFilter === null} onClick={() => onPickTable(null)}>Toutes</Chip>
      {db.tables.map((t) => (
        <Chip key={t.id} on={tableFilter === t.id} onClick={() => onPickTable(t.id)}>{t.name} {count(t.id)}</Chip>
      ))}
      <Chip on={tableFilter === NO_TABLE} onClick={() => onPickTable(NO_TABLE)}>Sans table {count(NO_TABLE)}</Chip>
    </div>
  );
}

function GuestCard({ guest: g, table, duplicate, onToggle }: { guest: Guest; table: string; duplicate: boolean; onToggle: () => void }) {
  const cat = g.category === "couple" || g.category === "famille" ? g.category : "single";
  const at = g.checkedInAt ? hhmm(g.checkedInAt) : "";
  return (
    <li
      className={cn(
        "flex items-center gap-2.5 rounded-[14px] py-2.5 pl-3.5 pr-2.5",
        duplicate ? "border-2 border-bad bg-bad-bg" : cn("border bg-card", at ? "border-ok" : "border-line"),
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="m-0 truncate text-base leading-6 text-muted">
          <span className="font-semibold text-ink">{g.name}</span> ({cat})
        </p>
        <p className="m-0 mt-0.5 text-[15px] font-semibold text-accent">{table}</p>
        <p className="m-0 mt-0.5 font-mono text-xs tracking-[1px] text-muted">{g.code}</p>
        {duplicate && <p role="alert" className="m-0 mt-1 text-sm font-bold text-bad">Déjà arrivé à {at}</p>}
      </div>
      {at ? (
        <button
          type="button"
          onClick={onToggle}
          aria-label={`${g.name} : arrivé à ${at}, toucher pour annuler`}
          className="flex h-[52px] flex-none cursor-pointer flex-col items-center justify-center rounded-[14px] border-0 bg-ok-bg px-2.5 text-[13px] font-semibold leading-4 tabular-nums text-ok"
        >
          <Icon name="check" size={18} strokeWidth={2.2} />
          {at}
        </button>
      ) : (
        <button
          type="button"
          onClick={onToggle}
          aria-label={`Confirmer l'arrivée de ${g.name}`}
          className="inline-flex size-[52px] flex-none cursor-pointer items-center justify-center rounded-[14px] border-0 bg-accent text-on-accent hover:bg-accent-600"
        >
          <Icon name="check" size={26} strokeWidth={2.2} />
        </button>
      )}
    </li>
  );
}
