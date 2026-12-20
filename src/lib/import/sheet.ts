/**
 * Lecture d'un fichier Excel (.xlsx) ou CSV, sans dépendance externe.
 * Renvoie la première feuille sous forme de lignes de cellules texte.
 *
 * .xlsx = archive zip : on lit le répertoire central, on décompresse avec
 * DecompressionStream("deflate-raw") (navigateurs récents) puis on lit le XML.
 */

export type Sheet = { name: string; rows: string[][] };

export async function readSpreadsheet(file: File): Promise<Sheet> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".csv") || lower.endsWith(".txt") || file.type === "text/csv") {
    return { name: file.name, rows: parseCsv(await file.text()) };
  }
  if (lower.endsWith(".xls")) throw new Error("Ancien format .xls : enregistrez le fichier en .xlsx (Excel 2007 ou plus récent) ou en .csv.");
  return { name: file.name, rows: await readXlsx(new Uint8Array(await file.arrayBuffer())) };
}

/* ------------------------------------ CSV ------------------------------------ */

export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const first = src.split(/\r?\n/, 1)[0] ?? "";
  const count = (c: string) => first.split(c).length - 1;
  const sep = [";", ",", "\t"].sort((a, b) => count(b) - count(a))[0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"' && cell === "") quoted = true;
    else if (ch === sep) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.map((r) => r.map((c) => c.trim()));
}

/* ------------------------------------ XLSX ------------------------------------ */

type ZipEntry = { name: string; method: number; size: number; offset: number };

function zipEntries(buf: Uint8Array): ZipEntry[] {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("Ce fichier n'est pas un fichier Excel (.xlsx) valide.");
  const total = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const out: ZipEntry[] = [];
  const dec = new TextDecoder();
  for (let n = 0; n < total; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true);
    const size = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    const offset = dv.getUint32(p + 42, true);
    out.push({ name: dec.decode(buf.subarray(p + 46, p + 46 + nameLen)), method, size, offset });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") throw new Error("Ce navigateur ne sait pas lire les fichiers .xlsx : mettez-le à jour ou utilisez un fichier .csv.");
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function readEntry(buf: Uint8Array, e: ZipEntry): Promise<string> {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const start = e.offset + 30 + dv.getUint16(e.offset + 26, true) + dv.getUint16(e.offset + 28, true);
  const raw = buf.subarray(start, start + e.size);
  const bytes = e.method === 0 ? raw : e.method === 8 ? await inflate(raw) : null;
  if (!bytes) throw new Error("Compression non prise en charge dans ce fichier Excel.");
  return new TextDecoder().decode(bytes);
}

const unescapeXml = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, "&");

/** Tout le texte des balises <t> d'un fragment (texte enrichi compris). */
const allText = (xml: string) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescapeXml(m[1])).join("");

const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

/** "C12" → 2 (colonne C, en partant de 0) */
function colIndex(ref: string): number {
  const letters = ref.match(/^[A-Z]+/)?.[0] ?? "A";
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export async function readXlsx(buf: Uint8Array): Promise<string[][]> {
  const entries = zipEntries(buf);
  const get = (name: string) => entries.find((e) => e.name === name);
  const text = async (name: string) => {
    const e = get(name);
    return e ? readEntry(buf, e) : "";
  };

  // Première feuille du classeur (dans l'ordre des onglets)
  let sheetPath = "xl/worksheets/sheet1.xml";
  const wb = await text("xl/workbook.xml");
  const firstSheet = wb.match(/<sheet\s[^>]*>/)?.[0];
  const rid = firstSheet && (attr(firstSheet, "r:id") ?? attr(firstSheet, "[a-zA-Z0-9]+:id"));
  if (rid) {
    const rels = await text("xl/_rels/workbook.xml.rels");
    const rel = [...rels.matchAll(/<Relationship\s[^>]*>/g)].map((m) => m[0]).find((r) => attr(r, "Id") === rid);
    const target = rel && attr(rel, "Target");
    if (target) sheetPath = target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\//, "")}`;
  }
  if (!get(sheetPath)) throw new Error("Aucune feuille trouvée dans ce fichier Excel.");

  const sst = await text("xl/sharedStrings.xml");
  const shared = [...sst.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => allText(m[1]));

  const xml = await text(sheetPath);
  const rows: string[][] = [];
  for (const rm of xml.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)) {
    const r = Number(attr(rm[1], "r")) || rows.length + 1;
    const cells: string[] = [];
    for (const cm of rm[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const a = cm[1];
      const body = cm[2] ?? "";
      const ref = attr(a, "r");
      const idx = ref ? colIndex(ref) : cells.length;
      const type = attr(a, "t");
      const v = body.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      let val = "";
      if (type === "s") val = shared[Number(v)] ?? "";
      else if (type === "inlineStr") val = allText(body);
      else if (type === "b") val = v === "1" ? "VRAI" : "FAUX";
      else if (v !== undefined) val = unescapeXml(v);
      // 14.000000000000002 → 14
      if (!type || type === "n") {
        const num = Number(val);
        if (val !== "" && Number.isFinite(num)) val = String(Math.round(num * 1e9) / 1e9);
      }
      cells[idx] = val.trim();
    }
    while (rows.length < r - 1) rows.push([]);
    rows.push(Array.from(cells, (c) => c ?? ""));
  }
  return rows;
}
