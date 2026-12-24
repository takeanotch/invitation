// src/app/accueil/app.webmanifest/route.ts
/** Permet d'installer l'accueil des invités sur l'écran d'accueil du téléphone, comme une app. */
export const dynamic = "force-static";

export function GET() {
  return new Response(
    JSON.stringify({
      id: "/accueil",
      name: "Accueil des invités",
      short_name: "Accueil invités",
      lang: "fr",
      start_url: "/accueil",
      scope: "/accueil",
      display: "standalone",
      background_color: "#f7f5f2",
      theme_color: "#f7f5f2",
      icons: [
        { src: "/favicon.svg", sizes: "any", type: "image/svg+xml" },
        { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      ],
    }),
    { headers: { "Content-Type": "application/manifest+json; charset=utf-8" } },
  );
}
