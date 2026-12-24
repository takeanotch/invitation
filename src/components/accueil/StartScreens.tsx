// src/components/accueil/StartScreens.tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/my-ui/button";
import { Field, Input } from "@/components/my-ui/field";
import { Icon } from "@/components/my-ui/icon";
import { PasswordInput } from "@/components/my-ui/inputs";
import { cn } from "@/components/my-ui/lib/utils";
import { ThemeToggle } from "@/components/my-ui/theme";
import { ApiError, login, type SyncResult } from "@/lib/accueil/store";
import { AIcon, BackButton, Bar } from "./ui";

/** Connexion : même compte que sur le site, sans adresse à taper puisqu'on y est déjà. */
export function LoginScreen({ defaultEmail, message, onLogged, onBack }: { defaultEmail: string; message: string; onLogged: () => void; onBack?: () => void }) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(message);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const mail = email.trim().toLowerCase();
    if (!mail || !password) return setError("E-mail et mot de passe requis.");
    setBusy(true);
    setError("");
    try {
      await login(mail, password);
      onLogged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de joindre le site. Vérifie la connexion internet.");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-2.5">
      <div className="flex min-h-11 items-center justify-between">
        {onBack ? <BackButton onClick={onBack} label="Retour à l'accueil des invités" /> : <span />}
        <ThemeToggle className="size-11 cursor-pointer" />
      </div>
      <div className="mb-9 mt-10 flex flex-col items-center gap-2 text-center">
        <span className="inline-flex size-[72px] items-center justify-center rounded-[20px] bg-accent-100 text-accent">
          <AIcon name="x-heart" size={36} />
        </span>
        <h1 className="m-0 font-serif text-[30px] font-semibold leading-9">Votre Invitation</h1>
        <p className="m-0 text-[15px] text-muted">Accueil des invités</p>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-3.5 [&_input]:text-base [&_label]:text-sm">
        <Field label="E-mail">
          <Input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.com" className="h-[54px] rounded-xl" />
        </Field>
        <Field label="Mot de passe" className="[&>span]:h-[54px] [&>span]:rounded-xl">
          <PasswordInput autoComplete="current-password" value={password} onChange={setPassword} meter={false} />
        </Field>
        {error && <p role="alert" className="m-0 text-sm text-warn-ink">{error}</p>}
        <Button type="submit" loading={busy} className="h-[54px] w-full rounded-[14px] text-[17px]">Se connecter</Button>
      </form>
      <p className="m-0 mt-7 text-center text-[13px] leading-[19px] text-muted">
        Même compte que sur le site. La première connexion a besoin d&apos;internet : elle télécharge toutes les invitations pour travailler hors ligne ensuite.
      </p>
    </div>
  );
}

/** Première copie des invitations sur l'appareil. */
export function SyncScreen({ result, error, onRetry, onContinue }: { result: SyncResult | null; error: string; onRetry: () => void; onContinue?: () => void }) {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-60px)] w-full max-w-md flex-col justify-center gap-[22px] px-3.5">
      <span className="inline-flex size-16 items-center justify-center rounded-full bg-accent-100 text-accent">
        <Icon name="download" size={30} />
      </span>
      <div>
        <h1 className="m-0 text-2xl font-semibold leading-8">Préparation hors ligne</h1>
        <p className="m-0 mt-1.5 text-[15px] text-muted">Téléchargement de toutes les invitations, tous côtés confondus.</p>
      </div>
      <Bar ratio={result ? 1 : 0.3} label="Téléchargement" className={cn("h-2.5", !result && !error && "animate-pulse")} />
      <ul className="m-0 flex list-none flex-col gap-3 p-0 text-[15px]">
        {[
          result ? `Invitations : ${result.invitations} (tous côtés)` : "Invitations…",
          result ? `Tables : ${result.tables}` : "Tables…",
          result ? "Prêt à fonctionner hors ligne" : "Paramètres du mariage…",
        ].map((s) => (
          <li key={s} className={cn("flex items-center gap-2.5", result ? "text-ok" : "text-muted")}>
            <Icon name="check" size={18} />
            {s}
          </li>
        ))}
      </ul>
      {error && (
        <>
          <p role="alert" className="m-0 text-[15px] text-warn-ink">{error}</p>
          <Button onClick={onRetry} className="h-[52px] rounded-[14px] text-base">Réessayer</Button>
          {onContinue && <Button variant="secondary" onClick={onContinue} className="h-[52px] rounded-[14px] text-base">Continuer hors ligne</Button>}
        </>
      )}
    </div>
  );
}
