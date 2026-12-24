// src/lib/accueil/store.ts
"use client";

import { useSyncExternalStore } from "react";
import { norm } from "@/components/my-ui/lib/utils";
import type { Invitation, Profile, ReceptionTable, Settings } from "@/lib/types";
import { displayName } from "@/lib/utils";

/*
  Données de l'accueil des invités (même fonctionnement que l'app Android) :
  copie locale des invitations et des tables dans le navigateur, pointage immédiat,
  envoi au site dès qu'il y a du réseau. Aucun invité n'est jamais supprimé de l'appareil.
*/

export type Guest = {
  id: string;
  code: string;
  name: string;
  /** Nom sans accents ni majuscules, pour la recherche */
  norm: string;
  category: string;
  places: number;
  tableId: string | null;
  checkedInAt: string | null;
  /** Arrivée pas encore envoyée au site */
  dirty: boolean;
  /** Augmente à chaque pointage fait ici */
  v: number;
};
export type GuestTable = { id: string; name: string; capacity: number; position: number };

export type AccueilDb = {
  /** Première synchro terminée : l'accueil peut s'ouvrir sans réseau */
  ready: boolean;
  /** Session refusée par le site : l'accueil continue hors ligne */
  expired: boolean;
  syncEnabled: boolean;
  lastSyncAt: number;
  email: string;
  couple: string;
  guests: Guest[];
  tables: GuestTable[];
};

const KEY = "accueil-invites";
const EMPTY: AccueilDb = { ready: false, expired: false, syncEnabled: true, lastSyncAt: 0, email: "", couple: "", guests: [], tables: [] };

// ─── Copie locale ───
let raw: string | null = null;
let db: AccueilDb = EMPTY;
let serverReachable = true;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Relit le stockage : un autre onglet a pu y écrire. */
function read(): AccueilDb {
  try {
    const now = localStorage.getItem(KEY);
    if (now !== null && now !== raw) {
      db = { ...EMPTY, ...(JSON.parse(now) as Partial<AccueilDb>) };
      raw = now;
    }
  } catch {
    /* stockage indisponible : on garde les données en mémoire */
  }
  return db;
}

function update(fn: (d: AccueilDb) => AccueilDb) {
  db = fn(read());
  try {
    const next = JSON.stringify(db);
    localStorage.setItem(KEY, next);
    raw = next;
  } catch {
    /* navigation privée ou stockage plein : on garde les données en mémoire */
  }
  emit();
}

const isOnline = () => navigator.onLine && serverReachable;
function setReachable(v: boolean) {
  if (v === serverReachable) return;
  serverReachable = v;
  emit();
}

function subscribe(l: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && emit();
  listeners.add(l);
  window.addEventListener("storage", onStorage);
  window.addEventListener("online", l);
  window.addEventListener("offline", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("online", l);
    window.removeEventListener("offline", l);
  };
}

/** null pendant le rendu serveur, puis la copie locale. */
export const useAccueilDb = () => useSyncExternalStore<AccueilDb | null>(subscribe, read, () => null);
export const useOnline = () => useSyncExternalStore(subscribe, isOnline, () => true);

// ─── Outils ───
const time = (iso: string | null) => (iso ? Date.parse(iso) || Infinity : Infinity);
export const arrivedTime = (g: Guest) => (g.checkedInAt ? Date.parse(g.checkedInAt) || 0 : 0);
export const hhmm = (at: string | number) => new Date(at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
export const extractCode = (text: string) => text.match(/(\d{6})(?!.*\d)/)?.[1] ?? null;
const earliest = (a: string | null, b: string | null) => (time(b) < time(a) ? b : a);
const byName = (a: Guest, b: Guest) => a.name.localeCompare(b.name, "fr", { sensitivity: "base" });
const byPosition = (a: GuestTable, b: GuestTable) => a.position - b.position || a.name.localeCompare(b.name, "fr", { numeric: true });

// ─── API du site ───
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
/** Le site ne répond pas (réseau coupé ou trop lent) */
export class NetworkError extends Error {}

async function api<T>(url: string, body?: unknown): Promise<T> {
  let res: Response;
  let json: T & { error?: string };
  try {
    res = await fetch(url, {
      credentials: "same-origin",
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
      ...(body !== undefined && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    json = (await res.json().catch((e) => {
      if (res.ok) throw e;
      return {};
    })) as T & { error?: string };
  } catch {
    setReachable(false);
    throw new NetworkError("Le site ne répond pas.");
  }
  setReachable(true);
  if (!res.ok) {
    if (res.status === 401 && !url.startsWith("/api/auth/") && read().ready) update((d) => ({ ...d, expired: true }));
    throw new ApiError(res.status, json.error || `Erreur ${res.status}`);
  }
  return json;
}

export async function login(email: string, password: string) {
  await api("/api/auth/login", { email, password });
  update((d) => ({ ...d, email }));
}

/** Vérifie la session du site et la prolonge de 30 jours. */
export const refreshSession = () => api<{ me: Profile }>("/api/session");

const sendCheckIn = (id: string, value: string | null) => api("/api/db", { op: "invitation.update", ids: [id], patch: { checked_in_at: value } });

// ─── Pointage ───
export function setCheckIn(id: string, value: string | null) {
  update((d) => ({ ...d, guests: d.guests.map((g) => (g.id === id ? { ...g, checkedInAt: value, dirty: true, v: g.v + 1 } : g)) }));
}
/** Marque comme envoyé, sauf si l'invité a été re-pointé entre-temps. */
function markClean(id: string, value: string | null, v: number) {
  update((d) => ({ ...d, guests: d.guests.map((g) => (g.id === id && g.v === v ? { ...g, checkedInAt: value, dirty: false } : g)) }));
}
export const setSyncEnabled = (value: boolean) => update((d) => ({ ...d, syncEnabled: value }));

// ─── Synchro ───
export type SyncResult = { invitations: number; tables: number; sent: number };
type ServerData = { me: Profile; invitations: Invitation[]; tables: ReceptionTable[]; settings: Partial<Settings> | null };

let running: Promise<SyncResult> | null = null;
let again: Promise<SyncResult> | null = null;

/** Une seule synchro à la fois ; une demande faite pendant une synchro en relance une juste après. */
export function sync(): Promise<SyncResult> {
  if (!running) {
    running = doSync().finally(() => (running = null));
    return running;
  }
  again ??= running.catch(() => {}).then(() => {
    again = null;
    return sync();
  });
  return again;
}

/**
 * 1. Récupère tout depuis le site.
 * 2. Envoie les pointages faits ici ; si l'invité est déjà arrivé ailleurs, on garde la première arrivée.
 * 3. Met à jour la copie locale sans supprimer d'invité ni perdre ce qui n'a pas pu partir.
 */
async function doSync(): Promise<SyncResult> {
  const before = new Map(read().guests.map((g) => [g.id, g.v]));
  const data = await api<ServerData>("/api/data");
  if (data.me.role !== "admin" && data.me.role !== "client")
    throw new ApiError(403, "Ce compte n'a pas accès aux invitations. Connecte-toi avec un compte admin ou client.");

  const server = new Map<string, Guest>(
    data.invitations.map((i) => {
      const name = displayName(i);
      return [i.id, { id: i.id, code: i.code, name, norm: norm(name), category: i.category, places: i.places, tableId: i.table_id, checkedInAt: i.checked_in_at, dirty: false, v: 0 }];
    }),
  );

  let sent = 0;
  for (const g of read().guests.filter((x) => x.dirty)) {
    const remote = server.get(g.id);
    if (!remote) {
      // Invitation absente du site : rien à envoyer, mais l'invité reste sur l'appareil
      markClean(g.id, g.checkedInAt, g.v);
      continue;
    }
    const keep = g.checkedInAt && remote.checkedInAt ? earliest(remote.checkedInAt, g.checkedInAt) : g.checkedInAt;
    if (keep !== remote.checkedInAt) {
      try {
        await sendCheckIn(g.id, keep);
      } catch (e) {
        if (e instanceof ApiError && e.status !== 401) continue; // refusé pour cet invité : on réessaiera
        throw e;
      }
      sent++;
    }
    remote.checkedInAt = keep;
    markClean(g.id, keep, g.v);
  }

  update((d) => {
    const guests = new Map(d.guests.map((g) => [g.id, g]));
    for (const s of server.values()) {
      const mine = guests.get(s.id);
      // Pas encore envoyé, ou pointé pendant cette synchro : la valeur d'ici est la plus récente
      const keepMine = mine && (mine.dirty || (before.has(s.id) && before.get(s.id) !== mine.v));
      guests.set(s.id, { ...s, v: mine?.v ?? 0, ...(keepMine && { checkedInAt: mine.checkedInAt, dirty: mine.dirty }) });
    }
    const tables = new Map(d.tables.map((t) => [t.id, t]));
    for (const t of data.tables) tables.set(t.id, { id: t.id, name: t.name, capacity: t.capacity, position: t.position });
    return {
      ...d,
      ready: true,
      expired: false,
      lastSyncAt: Date.now(),
      email: data.me.email,
      couple: [data.settings?.mariee, data.settings?.marie].map((x) => x?.trim()).filter(Boolean).join(" & "),
      guests: [...guests.values()].sort(byName),
      tables: [...tables.values()].sort(byPosition),
    };
  });
  return { invitations: server.size, tables: data.tables.length, sent };
}

// ─── Export / import (même fichier que l'app Android) ───
const APP = "accueil-invites";
type ExportFile = {
  app: string;
  version: number;
  exportedAt: string;
  couple: string;
  tables: GuestTable[];
  invitations: Array<Pick<Guest, "id" | "code" | "name" | "category" | "places" | "tableId" | "checkedInAt">>;
};

export function exportJson(): string {
  const d = read();
  const file: ExportFile = {
    app: APP,
    version: 1,
    exportedAt: new Date().toISOString(),
    couple: d.couple,
    tables: d.tables,
    invitations: d.guests.map(({ id, code, name, category, places, tableId, checkedInAt }) => ({ id, code, name, category, places, tableId, checkedInAt })),
  };
  return JSON.stringify(file, null, 2);
}

/** Ajoute ce qui manque et garde la première arrivée connue ; ne supprime rien. */
export function importJson(text: string) {
  let file: Partial<ExportFile> | null = null;
  try {
    file = JSON.parse(text) as Partial<ExportFile>;
  } catch {
    /* fichier illisible : message ci-dessous */
  }
  if (file?.app !== APP || !Array.isArray(file.invitations)) throw new Error("ce fichier n'est pas un export de l'accueil des invités.");
  const invitations = file.invitations;
  const result = { total: invitations.length, added: 0, arrivals: 0, tables: 0 };
  update((d) => {
    const guests = new Map(d.guests.map((g) => [g.id, g]));
    for (const i of invitations) {
      const mine = guests.get(i.id);
      const at = i.checkedInAt ?? null;
      if (!mine) {
        guests.set(i.id, {
          id: i.id, code: i.code, name: i.name, norm: norm(i.name), category: i.category ?? "solo", places: i.places ?? 1,
          tableId: i.tableId ?? null, checkedInAt: at, dirty: !!at, v: 0,
        });
        result.added++;
        if (at) result.arrivals++;
      } else if (earliest(mine.checkedInAt, at) !== mine.checkedInAt) {
        guests.set(i.id, { ...mine, checkedInAt: at, dirty: true, v: mine.v + 1 });
        result.arrivals++;
      }
    }
    const known = new Set(d.tables.map((t) => t.id));
    const added = (file.tables ?? []).filter((t) => !known.has(t.id));
    result.tables = added.length;
    return { ...d, couple: d.couple || file.couple || "", guests: [...guests.values()].sort(byName), tables: [...d.tables, ...added].sort(byPosition) };
  });
  return result;
}
