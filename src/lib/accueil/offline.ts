// src/lib/accueil/offline.ts
"use client";

/** Garde la page d'accueil des invités dans le navigateur : elle s'ouvre aussi sans réseau. */
export async function keepPageOffline() {
  // Demande au navigateur de ne pas effacer les invités quand il manque de place
  void navigator.storage?.persist?.().catch(() => {});
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
  try {
    await navigator.serviceWorker.register("/accueil/sw.js", { scope: "/accueil" });
    const { active } = await navigator.serviceWorker.ready;
    await import("./jsqr"); // le lecteur de QR doit aussi être disponible hors ligne
    const urls = performance
      .getEntriesByType("resource")
      .map((r) => r.name)
      .filter((u) => u.includes("/_next/static/") || /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u));
    active?.postMessage({ keep: urls });
  } catch {
    /* pas de service worker (navigation privée…) : la page marche, mais il faut du réseau pour l'ouvrir */
  }
}
