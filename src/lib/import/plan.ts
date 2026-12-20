/**
 * Import Excel : lecture des colonnes et calcul de l'aperçu (ce qui sera créé, modifié, ignoré).
 * Rien n'est écrit ici : l'aperçu est montré en entier avant l'import.
 *
 * Règle du mariage : le nom d'une table commence toujours par son numéro (« 14 ACANTACEAE »).
 */
import type { Invitation, InvitationCategory, InvitationKind, ReceptionTable } from "../types";

export type RowStatus = "create" | "update" | "same" | "error";

const norm = (s: unknown) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Numéro d'une table d'après son nom : « 14 ACANTACEAE » → 14, « Table 7 » → 7. */
export function tableNumber(name: string | null | undefined): number | null {
  const m = String(name ?? "").match(/^\s*(?:table\s*)?(?:n°|no|n)?\s*(\d{1,4})\b/i);
  return m ? Number(m[1]) : null;
}

/** Nom complet d'une table : toujours précédé de son numéro. */
export function tableName(num: number, label: string): string {
  const rest = label
    .replace(/^\s*(?:table\s*)?(?:n°|no|n)?\s*\d{1,4}\b[\s.:\-–—]*/i, "")
    .replace(/\s+/g, " ")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .trim();
  return rest ? `${num} ${rest}` : `Table ${num}`;
}

/** Trouve l'indice de chaque colonne attendue à partir de la ligne d'en-tête. */
function findHeader(rows: string[][], wanted: Record<string, string[]>, required: string[]) {
  for (let h = 0; h < Math.min(rows.length, 10); h++) {
    const cells = rows[h].map(norm);
    const idx: Record<string, number> = {};
    for (const [key, aliases] of Object.entries(wanted)) {
      const i = cells.findIndex((c) => aliases.includes(c));
      if (i >= 0) idx[key] = i;
    }
    if (required.every((k) => k in idx)) return { header: h, idx };
  }
  return null;
}

const cell = (row: string[], i: number | undefined) => (i === undefined ? "" : String(row[i] ?? "").trim());

/* ================================== Tables ================================== */

export type TablePlanRow = {
  line: number;
  number: number | null;
  name: string;
  capacity: number | null;
  description: string | null;
  status: RowStatus;
  existing: ReceptionTable | null;
  changes: string[];
  message: string;
};

/** Le numéro de la table se trouve dans son nom (« 14 ACANTACEAE ») : pas de colonne Numéro. */
export const TABLE_COLUMNS = {
  name: ["nom", "nom de la table", "table", "nom table", "categorie", "table categorie"],
  capacity: ["places", "place", "capacite", "nombre de places", "nb places"],
  description: ["description", "notes", "note"],
};

/**
 * @param owner propriétaire choisi pour les tables importées (null = partagée)
 * @param ownerLabel nom lisible d'un propriétaire, pour l'aperçu
 */
export function planTables(
  rows: string[][],
  existing: ReceptionTable[],
  owner: string | null = null,
  ownerLabel: (id: string | null) => string = (id) => (id ? "réservée" : "partagée"),
): { rows: TablePlanRow[]; error: string | null } {
  const head = findHeader(rows, TABLE_COLUMNS, ["name"]);
  if (!head) return { rows: [], error: "Colonnes introuvables. La première ligne doit contenir « Nom » (le nom de la table avec son numéro, ex. « 14 ACANTACEAE ») et « Places »." };
  const { header, idx } = head;

  const byNumber = new Map<number, ReceptionTable[]>();
  for (const t of existing) {
    const n = tableNumber(t.name);
    if (n !== null) byNumber.set(n, [...(byNumber.get(n) ?? []), t]);
  }
  const seen = new Map<number, number>();
  const out: TablePlanRow[] = [];

  rows.slice(header + 1).forEach((r, k) => {
    const line = header + k + 2;
    const rawName = cell(r, idx.name);
    const rawCap = cell(r, idx.capacity);
    const description = cell(r, idx.description) || null;
    if (!rawName && !rawCap) return; // ligne vide

    const number = tableNumber(rawName);
    const capacity = rawCap === "" ? null : /^\d+$/.test(rawCap) ? Number(rawCap) : NaN;
    const row: TablePlanRow = { line, number, name: "", capacity: capacity === null || Number.isNaN(capacity) ? null : capacity, description, status: "error", existing: null, changes: [], message: "" };

    if (number === null) {
      row.name = rawName;
      row.message = rawName ? "Le nom doit commencer par le numéro de la table (ex. « 14 ACANTACEAE »)" : "Nom de table manquant";
      return out.push(row);
    }
    row.name = tableName(number, rawName);
    if (Number.isNaN(capacity)) {
      row.message = `Nombre de places « ${rawCap} » invalide`;
      return out.push(row);
    }
    if (seen.has(number)) {
      row.message = `Table ${number} déjà présente à la ligne ${seen.get(number)}`;
      return out.push(row);
    }
    seen.set(number, line);

    const matches = byNumber.get(number) ?? [];
    if (matches.length > 1) {
      row.message = `Plusieurs tables ${number} existent déjà dans l'application (${matches.map((t) => t.name).join(", ")})`;
      return out.push(row);
    }
    const ex = matches[0] ?? null;
    row.existing = ex;
    if (!ex) {
      row.status = "create";
      if (row.capacity === null) row.capacity = 10;
      row.message = `Nouvelle table, ${row.capacity} places, ${ownerLabel(owner)}`;
      return out.push(row);
    }
    if (ex.name !== row.name) row.changes.push(`Nom : ${ex.name} → ${row.name}`);
    if (row.capacity !== null && ex.capacity !== row.capacity) row.changes.push(`Places : ${ex.capacity} → ${row.capacity}`);
    if (ex.position !== number) row.changes.push(`Ordre : ${ex.position} → ${number}`);
    if (description !== null && (ex.description ?? "") !== description) row.changes.push("Description modifiée");
    if ((ex.owner_id ?? null) !== owner) row.changes.push(`Propriétaire : ${ownerLabel(ex.owner_id ?? null)} → ${ownerLabel(owner)}`);
    row.status = row.changes.length ? "update" : "same";
    row.message = row.changes.length ? row.changes.join(" · ") : "Déjà à jour";
    out.push(row);
  });
  return { rows: out, error: out.length ? null : "Aucune ligne de table dans ce fichier." };
}

/** Ce que l'API reçoit pour les lignes cochées */
export function tableActions(rows: TablePlanRow[], owner: string | null = null) {
  return {
    create: rows
      .filter((r) => r.status === "create")
      .map((r) => ({ name: r.name, capacity: r.capacity ?? 10, position: r.number!, description: r.description, owner_id: owner })),
    update: rows
      .filter((r) => r.status === "update" && r.existing)
      .map((r) => ({
        id: r.existing!.id,
        patch: {
          name: r.name,
          position: r.number!,
          owner_id: owner,
          ...(r.capacity !== null ? { capacity: r.capacity } : {}),
          ...(r.description !== null ? { description: r.description } : {}),
        },
      })),
  };
}

/* ================================= Invités ================================= */

export type GuestPlanRow = {
  line: number;
  code: string;
  name: string;
  category: InvitationCategory | null;
  places: number | null;
  kind: InvitationKind | null;
  tableNum: number | null;
  phone: string | null;
  notes: string | null;
  status: RowStatus;
  existing: Invitation | null;
  table: ReceptionTable | null;
  /** Ce qui sera modifié (texte lisible) */
  changes: string[];
  /** À vérifier, sans bloquer */
  warnings: string[];
  patch: Partial<Pick<Invitation, "name" | "category" | "places" | "table_id" | "phone" | "notes">>;
  message: string;
};

export const GUEST_COLUMNS = {
  code: ["code", "code invitation", "code d invitation"],
  name: ["nom", "nom de l invite", "invite", "nom invite", "nom des invites", "nom systeme", "nom dans le systeme"],
  category: ["categorie", "category"],
  kind: ["type"],
  places: ["places", "place", "nombre de places", "nb places"],
  table: ["table", "numero de table", "n table", "no table", "numero table", "table numero"],
  phone: ["telephone", "tel", "phone"],
  notes: ["notes", "note"],
};

function parseCategory(v: string): InvitationCategory | null | undefined {
  const n = norm(v);
  if (!n) return null;
  if (n.startsWith("solo") || n === "seul" || n === "single") return "solo";
  if (n.startsWith("couple")) return "couple";
  return undefined; // invalide
}

function parseKind(v: string): InvitationKind | null | undefined {
  const n = norm(v);
  if (!n) return null;
  if (n.startsWith("num") || n === "digital" || n === "lien") return "digital";
  if (n.startsWith("pap") || n === "paper") return "paper";
  return undefined;
}

export function planGuests(rows: string[][], invitations: Invitation[], tables: ReceptionTable[]): { rows: GuestPlanRow[]; error: string | null } {
  const head = findHeader(rows, GUEST_COLUMNS, ["code", "name"]) ?? findHeader(rows, GUEST_COLUMNS, ["name"]) ?? findHeader(rows, GUEST_COLUMNS, ["code"]);
  if (!head) return { rows: [], error: "Colonnes introuvables. La première ligne doit contenir au moins « Code » ou « Nom », et « Table »." };
  const { header, idx } = head;

  const byCode = new Map(invitations.map((i) => [i.code, i]));
  const byName = new Map<string, Invitation[]>();
  for (const i of invitations) byName.set(norm(i.name), [...(byName.get(norm(i.name)) ?? []), i]);
  const tableByNum = new Map<number, ReceptionTable[]>();
  for (const t of tables) {
    const n = tableNumber(t.name);
    if (n !== null) tableByNum.set(n, [...(tableByNum.get(n) ?? []), t]);
  }
  const tableLabel = (id: string | null) => (id ? tables.find((t) => t.id === id)?.name ?? "table inconnue" : "sans table");
  const seenCode = new Map<string, number>();
  const out: GuestPlanRow[] = [];

  rows.slice(header + 1).forEach((r, k) => {
    const line = header + k + 2;
    const code = cell(r, idx.code).replace(/\s/g, "");
    const name = cell(r, idx.name).replace(/\s+/g, " ");
    const rawCat = cell(r, idx.category);
    const rawKind = cell(r, idx.kind);
    const rawPlaces = cell(r, idx.places);
    const rawTable = cell(r, idx.table);
    const phone = cell(r, idx.phone) || null;
    const notes = cell(r, idx.notes) || null;
    if (!code && !name && !rawTable) return; // ligne vide

    const row: GuestPlanRow = {
      line, code, name, category: null, places: null, kind: null, tableNum: null, phone, notes,
      status: "error", existing: null, table: null, changes: [], warnings: [], patch: {}, message: "",
    };
    const fail = (m: string) => {
      row.message = m;
      out.push(row);
    };

    const category = parseCategory(rawCat);
    if (category === undefined) return fail(`Catégorie « ${rawCat} » inconnue (Solo ou Couple)`);
    row.category = category;
    const kind = parseKind(rawKind);
    if (kind === undefined) return fail(`Type « ${rawKind} » inconnu (Numérique ou Papier)`);
    row.kind = kind;
    if (rawPlaces) {
      if (!/^\d+$/.test(rawPlaces) || Number(rawPlaces) < 1) return fail(`Nombre de places « ${rawPlaces} » invalide`);
      row.places = Number(rawPlaces);
    }

    // Table : un numéro (14) ou un nom qui commence par le numéro (« 14 ACANTACEAE »). Vide = on n'y touche pas.
    if (rawTable && !/^(-|—|sans table|aucune)$/i.test(rawTable)) {
      const n = /^\d{1,4}$/.test(rawTable) ? Number(rawTable) : tableNumber(rawTable);
      if (n === null) return fail(`Table « ${rawTable} » : le numéro de table manque`);
      row.tableNum = n;
      const found = tableByNum.get(n) ?? [];
      if (found.length === 0) return fail(`La table ${n} n'existe pas dans l'application : importez d'abord les tables`);
      if (found.length > 1) return fail(`Plusieurs tables portent le numéro ${n} (${found.map((t) => t.name).join(", ")})`);
      row.table = found[0];
    }

    if (code) {
      if (!/^\d{6}$/.test(code)) return fail(`Code « ${code} » invalide (6 chiffres)`);
      if (seenCode.has(code)) return fail(`Code ${code} déjà présent à la ligne ${seenCode.get(code)}`);
      seenCode.set(code, line);
      const ex = byCode.get(code);
      if (!ex) return fail(`Aucune invitation avec le code ${code} dans l'application`);
      row.existing = ex;
      if (row.table && ex.table_id !== row.table.id) {
        row.patch.table_id = row.table.id;
        row.changes.push(`Table : ${tableLabel(ex.table_id)} → ${row.table.name}`);
        if (ex.table_id) row.warnings.push(`Avait déjà la table ${tableLabel(ex.table_id)}`);
      }
      if (name && name !== ex.name) {
        if (norm(name) === norm(ex.name)) {
          // même nom, écrit autrement (majuscules, accents) : on garde celui de l'application
        } else {
          row.patch.name = name;
          row.changes.push(`Nom : ${ex.name} → ${name}`);
        }
      }
      if (row.category && row.category !== ex.category) {
        row.patch.category = row.category;
        row.changes.push(`Catégorie : ${ex.category} → ${row.category}`);
      }
      if (row.places !== null && row.places !== ex.places) {
        row.patch.places = row.places;
        row.changes.push(`Places : ${ex.places} → ${row.places}`);
      }
      if (phone && phone !== (ex.phone ?? "")) {
        row.patch.phone = phone;
        row.changes.push("Téléphone modifié");
      }
      if (notes && notes !== (ex.notes ?? "")) {
        row.patch.notes = notes;
        row.changes.push("Notes modifiées");
      }
      row.status = row.changes.length ? "update" : "same";
      row.message = row.changes.length ? row.changes.join(" · ") : "Déjà à jour";
      return out.push(row);
    }

    // Pas de code : nouvelle invitation
    if (!name) return fail("Ni code ni nom : impossible de savoir de quelle invitation il s'agit");
    const cat: InvitationCategory = row.category ?? (row.places !== null && row.places >= 2 ? "couple" : "solo");
    row.category = cat;
    row.places = row.places ?? (cat === "couple" ? 2 : 1);
    row.kind = row.kind ?? "digital";
    row.status = "create";
    row.changes.push(`Nouvelle invitation ${cat}, ${row.places} place${row.places > 1 ? "s" : ""}${row.table ? `, table ${row.table.name}` : ", sans table"}`);
    const same = byName.get(norm(name)) ?? [];
    if (same.length) row.warnings.push(`Le même nom existe déjà (code ${same.map((i) => i.code).join(", ")}) : risque de doublon`);
    row.message = row.changes.join(" · ");
    out.push(row);
  });
  return { rows: out, error: out.length ? null : "Aucune ligne d'invité dans ce fichier." };
}

export function guestActions(rows: GuestPlanRow[]) {
  return {
    create: rows
      .filter((r) => r.status === "create")
      .map((r) => ({
        name: r.name,
        category: r.category ?? "solo",
        places: r.places ?? 1,
        kind: r.kind ?? "digital",
        table_id: r.table?.id ?? null,
        phone: r.phone,
        notes: r.notes,
      })),
    update: rows.filter((r) => r.status === "update" && r.existing).map((r) => ({ id: r.existing!.id, patch: r.patch })),
  };
}
