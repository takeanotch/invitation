"use client";

import { useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  Dropzone,
  Field,
  Segmented,
  Select,
  StatLine,
  Tabs,
  useNotify,
  type Column,
} from "@/components/my-ui";
import { Gate, Page, PageHeader } from "@/components/admin/Gate";
import { authFetch } from "@/lib/api";
import { useStore } from "@/lib/store";
import { readSpreadsheet } from "@/lib/import/sheet";
import {
  guestActions,
  planGuests,
  planTables,
  tableActions,
  type GuestPlanRow,
  type RowStatus,
  type TablePlanRow,
} from "@/lib/import/plan";

export default function ImportRoute() {
  return (
    <Gate need="admin">
      <ImportPage />
    </Gate>
  );
}

type Kind = "tables" | "invitations";

function ImportPage() {
  const [tab, setTab] = useState<Kind>("tables");
  return (
    <Page>
      <PageHeader
        title="Import Excel"
        subtitle="Déposez un fichier Excel (.xlsx) ou CSV : tout ce qui sera importé s'affiche d'abord, ligne par ligne, avec les problèmes à corriger. Rien n'est enregistré avant votre confirmation."
      />
      <Tabs
        label="Que voulez-vous importer ?"
        value={tab}
        onChange={setTab}
        items={[
          { value: "tables", label: "1. Tables" },
          { value: "invitations", label: "2. Invités" },
        ]}
      />
      {tab === "tables" ? <TablesImport /> : <GuestsImport />}
    </Page>
  );
}

/* ----------------------------------------------------------------------------- */

const STATUS: Record<RowStatus, { label: string; tone: "ok" | "info" | "neutral" | "bad" }> = {
  create: { label: "À créer", tone: "ok" },
  update: { label: "À modifier", tone: "info" },
  same: { label: "Inchangée", tone: "neutral" },
  error: { label: "Problème", tone: "bad" },
};

type Filter = "all" | "todo" | "error" | "warn";

/** Fichier déposé + lecture, commun aux deux onglets */
function useSheet() {
  const [file, setFile] = useState<{ name: string; rows: string[][]; key: number } | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  async function load(files: File[]) {
    const f = files[0];
    if (!f) return;
    setReading(true);
    setReadError(null);
    try {
      const s = await readSpreadsheet(f);
      setFile({ name: s.name, rows: s.rows, key: Date.now() });
    } catch (e) {
      setFile(null);
      setReadError(e instanceof Error ? e.message : "Fichier illisible.");
    }
    setReading(false);
  }
  return { file, readError, reading, load, reset: () => setFile(null) };
}

async function sendImport(op: Kind, actions: { create: unknown[]; update: unknown[] }) {
  const res = await authFetch("/api/import", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op, ...actions }),
  });
  const json = (await res.json().catch(() => ({}))) as { data?: { created: number; updated: number; errors: string[] }; error?: string };
  if (!res.ok || !json.data) throw new Error(json.error || "Erreur serveur");
  return json.data;
}

function FileBox({ kind, sheet }: { kind: Kind; sheet: ReturnType<typeof useSheet> }) {
  const help =
    kind === "tables" ? (
      <>
        Colonnes : <b>Nom</b> et <b>Places</b> (et <b>Description</b> si besoin). Le numéro se trouve dans le nom : chaque nom commence par le
        numéro de la table, par exemple « 14 ACANTACEAE ». Une table qui existe déjà avec ce numéro est mise à jour, sinon elle est créée.
      </>
    ) : (
      <>
        Colonnes : <b>Code</b>, <b>Nom</b>, <b>Table</b> (le numéro, par exemple 14), et si besoin <b>Places</b>, <b>Catégorie</b>, <b>Téléphone</b>,{" "}
        <b>Notes</b>. Avec un code, l&apos;invitation existante est mise à jour ; sans code, une nouvelle invitation est créée. Une case vide ne change
        rien. Importez d&apos;abord les tables.
      </>
    );
  return (
    <Card>
      <p className="m-0 text-[13px] text-ink-2">{help}</p>
      {sheet.file ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-head px-3 py-2 text-[13px]">
          <span className="min-w-0 truncate">
            <b>{sheet.file.name}</b> · {sheet.file.rows.length} lignes lues
          </span>
          <Button variant="secondary" size="sm" icon="refresh" onClick={sheet.reset}>
            Changer de fichier
          </Button>
        </div>
      ) : (
        <Dropzone
          title={sheet.reading ? "Lecture du fichier…" : "Déposer le fichier Excel ici"}
          hint="Excel (.xlsx) ou CSV · première feuille du classeur"
          accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onFiles={sheet.load}
        />
      )}
      {sheet.readError && <Alert tone="bad">{sheet.readError}</Alert>}
    </Card>
  );
}

/** Aperçu commun : chiffres, filtres, tableau complet, bouton d'import */
function Preview<T extends { line: number; status: RowStatus; warnings?: string[] }>({
  kind,
  fileKey,
  rows,
  columns,
  onImport,
}: {
  kind: Kind;
  fileKey: number;
  rows: T[];
  columns: Column<T>[];
  onImport: (selected: T[]) => Promise<void>;
}) {
  const importable = (r: T) => r.status === "create" || r.status === "update";
  const defaultIds = useMemo(
    () => rows.filter((r) => importable(r) && !(r.status === "create" && r.warnings?.length)).map((r) => r.line),
    [rows],
  );
  const [selected, setSelected] = useState<Array<string | number>>(defaultIds);
  const [filter, setFilter] = useState<Filter>("all");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const count = (s: RowStatus) => rows.filter((r) => r.status === s).length;
  const warned = rows.filter((r) => r.warnings?.length).length;
  const chosen = rows.filter((r) => importable(r) && selected.includes(r.line));
  const shown = rows.filter((r) =>
    filter === "all" ? true : filter === "todo" ? importable(r) : filter === "error" ? r.status === "error" : !!r.warnings?.length,
  );
  const what = kind === "tables" ? ["table", "tables"] : ["invitation", "invitations"];

  return (
    <>
      <StatLine
        items={[
          { value: count("create"), label: "À créer", tone: "ok" },
          { value: count("update"), label: "À modifier", tone: "info" },
          { value: count("same"), label: "Déjà à jour" },
          { value: count("error"), label: "Problèmes", tone: count("error") ? "bad" : undefined },
          ...(warned ? [{ value: warned, label: "À vérifier", tone: "warn" as const }] : []),
        ]}
      />
      {count("error") > 0 && (
        <Alert tone="bad" title={`${count("error")} ligne${count("error") > 1 ? "s" : ""} ne ${count("error") > 1 ? "seront" : "sera"} pas importée${count("error") > 1 ? "s" : ""}`}>
          Corrigez-les dans le fichier puis déposez-le à nouveau, ou importez seulement les autres lignes.
        </Alert>
      )}
      <DataTable<T>
        key={fileKey}
        rows={shown}
        columns={columns}
        getId={(r) => r.line}
        caption={kind === "tables" ? "Aperçu des tables" : "Aperçu des invités"}
        itemLabel={["ligne", "lignes"]}
        defaultSelected={defaultIds}
        onSelectionChange={setSelected}
        perPageOptions={[50, 100, 500]}
        defaultPerPage={500}
        toolbar={
          <Segmented<Filter>
            label="Afficher"
            value={filter}
            onChange={setFilter}
            items={[
              { value: "all", label: `Tout (${rows.length})` },
              { value: "todo", label: `À importer (${count("create") + count("update")})` },
              { value: "error", label: `Problèmes (${count("error")})` },
              ...(warned ? [{ value: "warn" as Filter, label: `À vérifier (${warned})` }] : []),
            ]}
          />
        }
      />
      <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-2 border-t border-line bg-card py-3">
        <span className="text-[13px] text-muted">
          {chosen.length} {chosen.length > 1 ? what[1] : what[0]} cochée{chosen.length > 1 ? "s" : ""} sur {count("create") + count("update")} à importer. Les lignes
          « Problème » et « Déjà à jour » sont ignorées.
        </span>
        <Button size="md" icon="upload" disabled={!chosen.length || busy} onClick={() => setConfirm(true)}>
          {busy ? "Import en cours…" : `Importer ${chosen.length} ${chosen.length > 1 ? what[1] : what[0]}`}
        </Button>
      </div>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        tone="primary"
        title={`Importer ${chosen.length} ${chosen.length > 1 ? what[1] : what[0]} ?`}
        description={`${chosen.filter((r) => r.status === "create").length} à créer et ${chosen.filter((r) => r.status === "update").length} à modifier, comme dans l'aperçu.`}
        confirmLabel="Importer"
        onConfirm={async () => {
          setConfirm(false);
          setBusy(true);
          try {
            await onImport(chosen);
          } finally {
            setBusy(false);
          }
        }}
      />
    </>
  );
}

const statusCell = <T extends { status: RowStatus; warnings?: string[] }>(r: T) => (
  <div className="flex flex-wrap gap-1">
    <Badge size="sm" tone={STATUS[r.status].tone}>
      {STATUS[r.status].label}
    </Badge>
    {!!r.warnings?.length && (
      <Badge size="sm" tone="warn">
        À vérifier
      </Badge>
    )}
  </div>
);

/* ---------------------------------- Tables ---------------------------------- */

function TablesImport() {
  const { tables, reload, profiles, me } = useStore();
  const sheet = useSheet();
  const toast = useNotify();
  // À qui appartiennent les tables importées : « shared » = partagée (tout le monde)
  const [owner, setOwner] = useState("shared");
  const ownerId = owner === "shared" ? null : owner;
  const ownerOptions = useMemo(
    () => [
      { value: "shared", label: "Partagée — tout le monde" },
      ...profiles
        .filter((p) => p.active && p.role !== "service")
        .map((p) => ({ value: p.id, label: p.id === me?.id ? `Moi (${p.full_name || p.email})` : p.full_name || p.email })),
    ],
    [profiles, me],
  );
  const ownerLabel = useMemo(() => {
    const names = new Map(profiles.map((p) => [p.id, p.full_name || p.email]));
    return (id: string | null) => (id ? `réservée à ${names.get(id) ?? "un compte inconnu"}` : "partagée");
  }, [profiles]);
  const plan = useMemo(
    () => (sheet.file ? planTables(sheet.file.rows, tables, ownerId, ownerLabel) : null),
    [sheet.file, tables, ownerId, ownerLabel],
  );

  const columns: Column<TablePlanRow>[] = [
    { key: "line", header: "Ligne", width: "70px", sort: (r) => r.line, cell: (r) => <span className="tabular-nums text-muted">{r.line}</span>, mobile: "aside" },
    { key: "status", header: "Statut", width: "130px", sort: (r) => r.status, cell: statusCell },
    { key: "num", header: "N°", width: "60px", sort: (r) => r.number ?? 9999, cell: (r) => <b className="tabular-nums">{r.number ?? "—"}</b> },
    { key: "name", header: "Nom de la table", sort: (r) => r.name, cell: (r) => r.name || "—", mobile: "title" },
    { key: "cap", header: "Places", width: "80px", align: "right", sort: (r) => r.capacity ?? 0, cell: (r) => r.capacity ?? "—" },
    { key: "msg", header: "Ce qui va se passer", cell: (r) => <span className={r.status === "error" ? "text-bad-ink" : "text-ink-2"}>{r.message}</span> },
  ];

  return (
    <>
      <FileBox kind="tables" sheet={sheet} />
      <Card>
        <Field
          label="Ces tables appartiennent à"
          hint="Partagée : tout le monde peut y placer des invités. Sinon, seule cette personne (et l'admin) la voit. S'applique à toutes les tables du fichier, nouvelles ou déjà existantes."
        >
          <Select value={owner} onChange={(v) => setOwner(v)} options={ownerOptions} />
        </Field>
      </Card>
      {plan?.error && <Alert tone="bad">{plan.error}</Alert>}
      {plan && !plan.error && (
        <Preview
          key={`${sheet.file!.key}-${owner}`}
          kind="tables"
          fileKey={sheet.file!.key}
          rows={plan.rows}
          columns={columns}
          onImport={async (chosen) => {
            try {
              const r = await sendImport("tables", tableActions(chosen, ownerId));
              await reload();
              if (r.errors.length) toast.warning(`Import partiel : ${r.created} créées, ${r.updated} modifiées`, { description: r.errors.join("\n") });
              else toast.success(`Tables importées : ${r.created} créées, ${r.updated} modifiées`);
              sheet.reset();
            } catch (e) {
              toast.error("Import impossible", { description: e instanceof Error ? e.message : undefined });
            }
          }}
        />
      )}
    </>
  );
}

/* ---------------------------------- Invités ---------------------------------- */

function GuestsImport() {
  const { tables, invitations, reload, tableById } = useStore();
  const sheet = useSheet();
  const toast = useNotify();
  const plan = useMemo(() => (sheet.file ? planGuests(sheet.file.rows, invitations, tables) : null), [sheet.file, invitations, tables]);

  const columns: Column<GuestPlanRow>[] = [
    { key: "line", header: "Ligne", width: "70px", sort: (r) => r.line, cell: (r) => <span className="tabular-nums text-muted">{r.line}</span>, mobile: "aside" },
    { key: "status", header: "Statut", width: "130px", sort: (r) => r.status, cell: statusCell },
    { key: "code", header: "Code", width: "90px", sort: (r) => r.code, cell: (r) => <span className="tabular-nums">{r.code || "—"}</span> },
    {
      key: "name",
      header: "Invité",
      sort: (r) => r.existing?.name ?? r.name,
      mobile: "title",
      cell: (r) => (
        <div className="min-w-0">
          <div className="truncate font-medium">{r.existing?.name ?? r.name ?? "—"}</div>
          {r.existing && r.name && r.name !== r.existing.name && <div className="truncate text-xs text-muted">Fichier : {r.name}</div>}
        </div>
      ),
    },
    {
      key: "table",
      header: "Table",
      sort: (r) => r.tableNum ?? 9999,
      cell: (r) => {
        const before = r.existing?.table_id ? tableById.get(r.existing.table_id)?.name ?? "?" : null;
        const after = r.table?.name ?? null;
        if (!after) return <span className="text-muted">{before ?? "Sans table"}</span>;
        if (before === after) return after;
        return (
          <span>
            {before && <span className="text-muted line-through">{before}</span>} {before && "→ "}
            <b>{after}</b>
          </span>
        );
      },
    },
    { key: "places", header: "Places", width: "80px", align: "right", sort: (r) => r.places ?? r.existing?.places ?? 0, cell: (r) => r.places ?? r.existing?.places ?? "—" },
    {
      key: "msg",
      header: "Ce qui va se passer",
      cell: (r) => (
        <div className="flex flex-col gap-0.5">
          <span className={r.status === "error" ? "text-bad-ink" : "text-ink-2"}>{r.message}</span>
          {r.warnings.map((w) => (
            <span key={w} className="text-xs text-warn-ink">
              {w}
            </span>
          ))}
        </div>
      ),
    },
  ];

  return (
    <>
      <FileBox kind="invitations" sheet={sheet} />
      {!tables.length && <Alert tone="warn">Aucune table dans l&apos;application : importez d&apos;abord les tables (onglet 1).</Alert>}
      {plan?.error && <Alert tone="bad">{plan.error}</Alert>}
      {plan && !plan.error && (
        <Preview
          key={sheet.file!.key}
          kind="invitations"
          fileKey={sheet.file!.key}
          rows={plan.rows}
          columns={columns}
          onImport={async (chosen) => {
            try {
              const r = await sendImport("invitations", guestActions(chosen));
              await reload();
              if (r.errors.length) toast.warning(`Import partiel : ${r.created} créées, ${r.updated} modifiées`, { description: r.errors.join("\n") });
              else toast.success(`Invités importés : ${r.created} créés, ${r.updated} modifiés`);
              sheet.reset();
            } catch (e) {
              toast.error("Import impossible", { description: e instanceof Error ? e.message : undefined });
            }
          }}
        />
      )}
    </>
  );
}
