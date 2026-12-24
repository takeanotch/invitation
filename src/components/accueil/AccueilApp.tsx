// src/components/accueil/AccueilApp.tsx
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Spinner } from "@/components/my-ui/button";
import { keepPageOffline } from "@/lib/accueil/offline";
import { ApiError, extractCode, refreshSession, setCheckIn, setSyncEnabled, sync, useAccueilDb, useOnline, type Guest, type SyncResult } from "@/lib/accueil/store";
import { HomeScreen } from "./HomeScreen";
import { prepareBeep } from "./ScannerPanel";
import { SettingsScreen } from "./SettingsScreen";
import { LoginScreen, SyncScreen } from "./StartScreens";
import { TablesScreen } from "./TablesScreen";

type Screen = "boot" | "login" | "syncing" | "home" | "settings" | "tables";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function AccueilApp() {
  const db = useAccueilDb();
  const online = useOnline();
  const [screen, setScreen] = useState<Screen>("boot");
  const [loginMessage, setLoginMessage] = useState("");
  const [progress, setProgress] = useState<{ result: SyncResult | null; error: string }>({ result: null, error: "" });

  const [query, setQuery] = useState("");
  const [queryAt, setQueryAt] = useState(0);
  const [tableFilter, setTableFilter] = useState<string | null>(null);
  const [showFilter, setShowFilter] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [toast, setToast] = useState<{ title: string; sub: string } | null>(null);
  const toastTimer = useRef(0);
  const live = useRef({ query, scanning });
  live.current = { query, scanning };

  const ready = !!db?.ready;
  const readyRef = useRef(ready);
  readyRef.current = ready;

  const initialSync = useCallback(async () => {
    setScreen("syncing");
    setProgress({ result: null, error: "" });
    try {
      const result = await sync();
      setProgress({ result, error: "" });
      await wait(700);
      setScreen("home");
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        setLoginMessage(e.status === 401 ? "Session refusée par le site. Reconnecte-toi." : e.message);
        setScreen("login");
      } else {
        setProgress({ result: null, error: e instanceof ApiError ? e.message : "Téléchargement interrompu. Vérifie la connexion internet." });
      }
    }
  }, []);

  // Ouverture : invités déjà sur l'appareil → accueil ; déjà connecté au site → première copie ; sinon connexion
  const booted = useRef(false);
  useEffect(() => {
    if (!db || booted.current) return;
    booted.current = true;
    if (location.hash) history.replaceState(null, "", location.pathname);
    void keepPageOffline();
    const session = refreshSession();
    if (db.ready) {
      setScreen("home");
      session.catch(() => {});
    } else {
      session.then(initialSync, () => setScreen("login"));
    }
  }, [db, initialSync]);

  // Le bouton « retour » du téléphone ramène à l'accueil au lieu de quitter la page
  const open = (s: "settings" | "tables") => {
    history.pushState(null, "", `#${s}`);
    setScreen(s);
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    const onPop = () => readyRef.current && setScreen("home");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const back = () => history.back();

  // Synchro toutes les 10 s tant que la page est à l'écran, et dès le retour du réseau
  const polling = ready && !!db?.syncEnabled && !db.expired && (screen === "home" || screen === "settings" || screen === "tables");
  useEffect(() => {
    if (!polling) return;
    let stopped = false;
    let timer = 0;
    const loop = async () => {
      clearTimeout(timer);
      if (navigator.onLine && document.visibilityState === "visible") await sync().catch(() => {});
      clearTimeout(timer);
      if (!stopped) timer = window.setTimeout(loop, 10_000);
    };
    const onVisible = () => document.visibilityState === "visible" && void loop();
    void loop();
    window.addEventListener("online", loop);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener("online", loop);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [polling]);

  function showToast(title: string, sub: string) {
    clearTimeout(toastTimer.current);
    setToast({ title, sub });
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }

  function changeQuery(v: string) {
    setQuery(v);
    setQueryAt(Date.now());
  }

  function toggleArrival(g: Guest, table: string) {
    const arriving = !g.checkedInAt;
    setCheckIn(g.id, arriving ? new Date().toISOString() : null);
    if (arriving) showToast(`Bienvenue ${g.name} !`, table);
    else showToast("Présence annulée", g.name);
    if (db?.syncEnabled && !db.expired && navigator.onLine) sync().catch(() => {});
    if (arriving && query) {
      const q = query;
      setTimeout(() => live.current.query === q && !live.current.scanning && setQuery(""), 900);
    }
  }

  let content: React.ReactNode;
  if (!db || screen === "boot") {
    content = (
      <div className="flex min-h-[calc(100dvh-60px)] items-center justify-center" role="status" aria-label="Chargement">
        <Spinner tone="accent" className="size-7" />
      </div>
    );
  } else if (screen === "login") {
    content = <LoginScreen key={loginMessage} defaultEmail={db.email} message={loginMessage} onLogged={initialSync} onBack={ready ? () => setScreen("home") : undefined} />;
  } else if (screen === "syncing") {
    content = <SyncScreen {...progress} onRetry={initialSync} onContinue={ready ? () => setScreen("home") : undefined} />;
  } else if (screen === "settings") {
    content = (
      <SettingsScreen
        db={db}
        online={online}
        onBack={back}
        onToggleSync={setSyncEnabled}
        onReconnect={() => {
          history.replaceState(null, "", location.pathname);
          setLoginMessage("");
          setScreen("login");
        }}
      />
    );
  } else {
    // Téléphone : un écran à la fois. Ordinateur : invités à gauche, tables à droite.
    content = (
      <div className="lg:grid lg:h-dvh lg:grid-cols-[minmax(400px,5fr)_7fr]">
        <div className={`${screen === "tables" ? "max-lg:hidden" : ""} lg:overflow-y-auto lg:border-r lg:border-line lg:p-6`}>
          <HomeScreen
            db={db}
            online={online}
            query={query}
            queryAt={queryAt}
            tableFilter={tableFilter}
            showFilter={showFilter}
            scanning={scanning && screen === "home"}
            onQuery={changeQuery}
            onToggleFilter={() => setShowFilter(!showFilter)}
            onPickTable={setTableFilter}
            onToggleScan={() => {
              if (!scanning) prepareBeep();
              setScanning(!scanning);
            }}
            onScanned={(text) => {
              changeQuery(extractCode(text) ?? text.trim());
              setTableFilter(null);
            }}
            onToggleArrival={toggleArrival}
            onOpenTables={() => open("tables")}
            onOpenSettings={() => open("settings")}
          />
        </div>
        <div className={`${screen === "home" ? "max-lg:hidden" : ""} lg:overflow-y-auto lg:p-6`}>
          <TablesScreen
            db={db}
            selected={tableFilter}
            onBack={screen === "tables" ? back : undefined}
            onOpenTable={(id) => {
              setQuery("");
              if (screen === "tables") {
                setTableFilter(id);
                setShowFilter(true);
                back();
              } else {
                setTableFilter(tableFilter === id ? null : id);
              }
            }}
          />
        </div>
      </div>
    );
  }

  const split = screen === "home" || screen === "tables";
  return (
    <main className={`accueil min-h-dvh bg-page px-[18px] pb-24 pt-4 text-ink ${split ? "lg:p-0" : ""}`}>
      {content}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-[18px]">
        {toast && (
          <div className="w-full max-w-md animate-toast-in rounded-[14px] bg-inverse px-4 py-3.5 text-on-inverse shadow-pop">
            <p className="m-0 text-base font-semibold">{toast.title}</p>
            <p className="m-0 mt-0.5 text-sm opacity-80">{toast.sub}</p>
          </div>
        )}
      </div>
    </main>
  );
}
