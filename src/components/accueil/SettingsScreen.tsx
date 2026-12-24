// src/components/accueil/SettingsScreen.tsx
"use client";

import { useRef, useState } from "react";
import { Spinner } from "@/components/my-ui/button";
import { SwitchRow } from "@/components/my-ui/choice";
import { useTheme } from "@/components/my-ui/theme";
import { ApiError, exportJson, hhmm, importJson, sync, type AccueilDb } from "@/lib/accueil/store";
import { AIcon, BackButton, Notice, type AccueilIcon } from "./ui";

const row = "rounded-2xl border border-line bg-card px-4 py-3";

export function SettingsScreen({ db, online, onBack, onToggleSync, onReconnect }: { db: AccueilDb; online: boolean; onBack: () => void; onToggleSync: (v: boolean) => void; onReconnect: () => void }) {
  const { resolved, setTheme } = useTheme();
  const dark = resolved === "dark";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function updateNow() {
    if (db.expired) return setMessage("Reconnecte-toi d'abord (bouton « Se reconnecter »).");
    if (!navigator.onLine) return setMessage("Pas de réseau : réessaie quand la connexion revient.");
    setBusy(true);
    try {
      const r = await sync();
      setMessage(`Mis à jour : ${r.invitations} invitations, ${r.tables} tables${r.sent ? `, ${r.sent} arrivée(s) envoyée(s)` : ""}.`);
    } catch (e) {
      if (!(e instanceof ApiError)) setMessage("Le site ne répond pas. Les invités restent sur l'appareil.");
      else if (e.status === 401) setMessage("Session expirée : reconnecte-toi. Les invités restent sur l'appareil.");
      else setMessage(`Le site a répondu : ${e.message}`);
    } finally {
      setBusy(false);
    }
  }

  function exportFile() {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, "0");
    const url = URL.createObjectURL(new Blob([exportJson()], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `invites-accueil-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setMessage(`Export terminé : ${db.guests.length} invitations enregistrées dans le fichier.`);
  }

  async function importFile(file: File) {
    try {
      const r = importJson(await file.text());
      setMessage(`Import terminé : ${r.total} invitations lues, ${r.added} ajoutée(s), ${r.arrivals} arrivée(s) récupérée(s), ${r.tables} table(s) ajoutée(s).`);
      if (r.arrivals && db.syncEnabled && online) sync().catch(() => {});
    } catch (e) {
      setMessage(`Import impossible : ${(e as Error).message}`);
    }
  }

  const syncSub = !db.syncEnabled
    ? "Coupé : tout reste sur cet appareil"
    : !online
      ? "Activé : en attente du réseau"
      : db.lastSyncAt
        ? `Activé : mis à jour à ${hhmm(db.lastSyncAt)}`
        : "Activé";

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <header className="flex items-center gap-1">
        <BackButton onClick={onBack} />
        <h1 className="m-0 text-xl font-semibold">Paramètres</h1>
        {busy && <Spinner tone="accent" className="ml-3 size-5" />}
      </header>
      {message && <Notice tone="accent">{message}</Notice>}

      <SwitchRow
        className={row}
        label={<span className="text-[15px] font-semibold">Synchroniser avec les autres appareils</span>}
        description={<span className="text-[13px]">{syncSub}</span>}
        checked={db.syncEnabled}
        onChange={(e) => onToggleSync(e.target.checked)}
      />
      <SwitchRow
        className={row}
        label={<span className="text-[15px] font-semibold">Mode sombre</span>}
        description={<span className="text-[13px]">{dark ? "Activé" : "Coupé : mode clair"}</span>}
        checked={dark}
        onChange={(e) => setTheme(e.target.checked ? "dark" : "light")}
      />
      <ActionRow icon="refresh" title="Mettre à jour maintenant" disabled={busy} onClick={updateNow}>
        Récupère les changements du site, comme un invité changé de table. Les arrivées de l&apos;appareil sont gardées.
      </ActionRow>
      <ActionRow icon="upload" title="Exporter les invités" disabled={busy} onClick={exportFile}>
        Enregistre les {db.guests.length} invitations de l&apos;appareil, avec les arrivées, dans un fichier.
      </ActionRow>
      <ActionRow icon="download" title="Importer des invités" disabled={busy} onClick={() => fileRef.current?.click()}>
        Ajoute les invités et les arrivées d&apos;un fichier exporté (autre appareil, app Android ou sauvegarde). Rien n&apos;est supprimé.
      </ActionRow>
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void importFile(f);
        }}
      />
      <ActionRow icon="x-login" title="Se reconnecter" disabled={busy} onClick={onReconnect}>
        {db.expired && "Session expirée. "}
        {db.email && `Compte : ${db.email}. `}
        Les invités de l&apos;appareil sont gardés.
      </ActionRow>
    </div>
  );
}

function ActionRow({ icon, title, disabled, onClick, children }: { icon: AccueilIcon; title: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`${row} flex w-full cursor-pointer items-center gap-3.5 text-left hover:bg-soft disabled:cursor-progress disabled:opacity-60`}>
      <AIcon name={icon} className="text-accent" />
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold text-ink">{title}</span>
        <span className="mt-0.5 block text-[13px] leading-[18px] text-muted">{children}</span>
      </span>
    </button>
  );
}
