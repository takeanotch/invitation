// src/app/accueil/page.tsx
import type { Metadata } from "next";
import { AccueilApp } from "@/components/accueil/AccueilApp";
import "./accueil.css";

export const metadata: Metadata = {
  title: "Accueil des invités",
  applicationName: "Accueil invités",
  manifest: "/accueil/app.webmanifest",
  appleWebApp: { capable: true, title: "Accueil invités", statusBarStyle: "default" },
};

/** Accueil du jour J : version web de l'app Android. Connexion propre à la page, puis utilisable hors ligne. */
export default function AccueilPage() {
  return <AccueilApp />;
}
