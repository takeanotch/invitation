import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/auth-server";

export const runtime = "nodejs";

/**
 * Import Excel (administrateur seulement).
 * Le navigateur montre d'abord l'aperçu complet ; ici on applique seulement les lignes cochées.
 *  { op: "tables", create: [{ name, capacity, position, description }], update: [{ id, patch }] }
 *  { op: "invitations", create: [{ name, category, places, kind, table_id, phone, notes }], update: [{ id, patch }] }
 */
type Row = Record<string, unknown>;
type Body = { op?: string; create?: Row[]; update?: { id?: string; patch?: Row }[] };

const TAB = ["name", "capacity", "position", "description", "owner_id"];
const INV_CREATE = ["name", "category", "places", "kind", "table_id", "phone", "notes"];
const INV_UPDATE = ["name", "category", "places", "table_id", "phone", "notes"];
const MAX = 2000;

const pick = (o: Row | undefined, keys: string[]) => {
  const out: Row = {};
  for (const k of keys) if (o && k in o) out[k] = o[k];
  return out;
};
const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

/** Le nom d'une table commence toujours par son numéro (préférence des mariés). */
const hasNumber = (name: unknown) => typeof name === "string" && /^\s*(?:table\s*)?\d{1,4}\b/i.test(name);

function checkInvitation(r: Row, tableIds: Set<string>): string | null {
  if ("name" in r && (typeof r.name !== "string" || !r.name.trim())) return "nom vide";
  if ("category" in r && !["solo", "couple"].includes(String(r.category))) return "catégorie invalide";
  if ("kind" in r && !["digital", "paper"].includes(String(r.kind))) return "type invalide";
  if ("places" in r && !(Number.isInteger(r.places) && (r.places as number) > 0)) return "nombre de places invalide";
  if ("table_id" in r && r.table_id !== null && !tableIds.has(String(r.table_id))) return "table introuvable";
  return null;
}

/** Exécute par petits paquets pour ne pas saturer la base. */
async function inChunks<T>(items: T[], size: number, fn: (x: T) => Promise<string | null>) {
  const errors: string[] = [];
  for (let i = 0; i < items.length; i += size) {
    const res = await Promise.all(items.slice(i, i + size).map(fn));
    res.forEach((e) => e && errors.push(e));
  }
  return errors;
}

export async function POST(req: Request) {
  const { profile, error: denied } = await requireRole(["admin"]);
  if (!profile) return denied as NextResponse;
  const b = (await req.json().catch(() => ({}))) as Body;
  const create = Array.isArray(b.create) ? b.create : [];
  const update = Array.isArray(b.update) ? b.update : [];
  if (create.length + update.length === 0) return bad("Rien à importer.");
  if (create.length + update.length > MAX) return bad(`Trop de lignes (maximum ${MAX}).`);
  const db = supabaseAdmin();

  if (b.op === "tables") {
    // Propriétaire : null = table partagée ; sinon un compte actif admin ou client
    const pr = await db.from("profiles").select("id").eq("active", true).in("role", ["admin", "client"]);
    if (pr.error) return bad(pr.error.message);
    const owners = new Set((pr.data ?? []).map((x) => x.id as string));
    const rows = create.map((r) => pick(r, TAB));
    for (const r of [...rows, ...update.map((u) => pick(u.patch, TAB))]) {
      if ("owner_id" in r && r.owner_id !== null && !owners.has(String(r.owner_id))) return bad("Propriétaire de table inconnu ou inactif.");
      if ("name" in r && !hasNumber(r.name)) return bad(`Le nom de table « ${String(r.name ?? "")} » doit commencer par son numéro.`);
      if ("capacity" in r && !(Number.isInteger(r.capacity) && (r.capacity as number) >= 0)) return bad("Nombre de places invalide.");
    }
    let created = 0;
    if (rows.length) {
      const ins = await db.from("reception_tables").insert(rows.map((r) => ({ owner_id: null, ...r }))).select("id");
      if (ins.error) return bad(ins.error.message);
      created = ins.data?.length ?? 0;
    }
    const errors = await inChunks(update, 10, async (u) => {
      if (!u.id) return "ligne sans identifiant";
      const r = await db.from("reception_tables").update(pick(u.patch, TAB)).eq("id", u.id);
      return r.error ? r.error.message : null;
    });
    return NextResponse.json({ data: { created, updated: update.length - errors.length, errors } });
  }

  if (b.op === "invitations") {
    const t = await db.from("reception_tables").select("id");
    if (t.error) return bad(t.error.message);
    const tableIds = new Set((t.data ?? []).map((x) => x.id as string));
    const rows = create.map((r) => pick(r, INV_CREATE));
    for (const r of rows) {
      const e = checkInvitation(r, tableIds);
      if (e) return bad(`Nouvelle invitation « ${String(r.name ?? "")} » : ${e}.`);
    }
    for (const u of update) {
      const e = checkInvitation(pick(u.patch, INV_UPDATE), tableIds);
      if (e) return bad(`Modification refusée : ${e}.`);
    }
    let created = 0;
    if (rows.length) {
      const ins = await db.from("invitations").insert(rows.map((r) => ({ ...r, created_by: profile.id }))).select("id");
      if (ins.error) return bad(ins.error.message);
      created = ins.data?.length ?? 0;
    }
    const errors = await inChunks(update, 10, async (u) => {
      if (!u.id) return "ligne sans identifiant";
      const patch = pick(u.patch, INV_UPDATE);
      if (!Object.keys(patch).length) return null;
      const r = await db.from("invitations").update(patch).eq("id", u.id);
      return r.error ? r.error.message : null;
    });
    return NextResponse.json({ data: { created, updated: update.length - errors.length, errors } });
  }

  return bad("Opération inconnue.");
}
