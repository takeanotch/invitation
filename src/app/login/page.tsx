// // // // // src/app/login/page.tsx
// // // // "use client";

// // // // import { Suspense, useEffect, useState } from "react";
// // // // import { useRouter, useSearchParams } from "next/navigation";
// // // // import { Logo } from "@/components/Logo";
// // // // import { Alert, Button, Field, Input, PasswordInput } from "@/components/my-ui";

// // // // function LoginForm() {
// // // //   const router = useRouter();
// // // //   const params = useSearchParams();
// // // //   const [email, setEmail] = useState("");
// // // //   const [password, setPassword] = useState("");
// // // //   const [busy, setBusy] = useState(false);
// // // //   const [error, setError] = useState("");
// // // //   const next = params.get("next") || "/admin";

// // // //   // Déjà connecté : on va directement à l'application
// // // //   useEffect(() => {
// // // //     fetch("/api/session", { cache: "no-store" }).then((r) => {
// // // //       if (r.ok) router.replace(next);
// // // //     });
// // // //   }, [router, next]);

// // // //   async function submit(e: React.FormEvent) {
// // // //     e.preventDefault();
// // // //     setBusy(true);
// // // //     setError("");
// // // //     try {
// // // //       const res = await fetch("/api/auth/login", {
// // // //         method: "POST",
// // // //         headers: { "Content-Type": "application/json" },
// // // //         body: JSON.stringify({ email, password }),
// // // //       });
// // // //       const json = (await res.json().catch(() => ({}))) as { error?: string };
// // // //       if (!res.ok) {
// // // //         setError(json.error || "Connexion impossible.");
// // // //         setBusy(false);
// // // //         return;
// // // //       }
// // // //       window.location.replace(next);
// // // //     } catch {
// // // //       setError("Serveur injoignable. Vérifiez votre réseau.");
// // // //       setBusy(false);
// // // //     }
// // // //   }

// // // //   return (
// // // //     <form onSubmit={submit} className="flex flex-col gap-4">
// // // //       {error && <Alert tone="bad">{error}</Alert>}
// // // //       <Field label="E-mail">
// // // //         <Input type="email" autoComplete="username" autoFocus required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.com" />
// // // //       </Field>
// // // //       <Field label="Mot de passe">
// // // //         <PasswordInput autoComplete="current-password" value={password} onChange={setPassword} meter={false} />
// // // //       </Field>
// // // //       <Button type="submit" size="lg" loading={busy} className="mt-1 w-full">
// // // //         Se connecter
// // // //       </Button>
// // // //     </form>
// // // //   );
// // // // }

// // // // export default function LoginPage() {
// // // //   return (
// // // //     <main className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-page px-4 py-10">
// // // //       {/* Fond : trame de points + deux halos de couleur floutés */}
// // // //       <div
// // // //         aria-hidden
// // // //         className="pointer-events-none absolute inset-0 -z-10 opacity-60"
// // // //         style={{
// // // //           backgroundImage: "radial-gradient(var(--line-strong) 1px, transparent 1px)",
// // // //           backgroundSize: "22px 22px",
// // // //           maskImage: "radial-gradient(ellipse 70% 60% at 50% 45%, #000 30%, transparent 75%)",
// // // //           WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 50% 45%, #000 30%, transparent 75%)",
// // // //         }}
// // // //       />
// // // //       <div aria-hidden className="pointer-events-none absolute -left-32 -top-32 -z-10 size-[26rem] rounded-full opacity-35 blur-3xl" style={{ background: "var(--accent)" }} />
// // // //       <div aria-hidden className="pointer-events-none absolute -bottom-40 -right-24 -z-10 size-[24rem] rounded-full opacity-25 blur-3xl" style={{ background: "var(--info)" }} />

// // // //       <div className="flex w-full max-w-[26rem] animate-pop-in flex-col items-center gap-7">
// // // //         <Logo vertical className="h-28" />

// // // //         <div className="w-full rounded-3xl border border-line bg-card/80 p-6 shadow-pop backdrop-blur-xl sm:p-8">
// // // //           <div className="mb-6 flex flex-col gap-1">
// // // //             <h1 className="m-0 text-[22px] font-semibold tracking-tight">Bon retour 👋</h1>
// // // //             <p className="m-0 text-[13px] text-muted">Connectez-vous pour gérer vos invitations.</p>
// // // //           </div>
// // // //           <Suspense>
// // // //             <LoginForm />
// // // //           </Suspense>
// // // //         </div>

// // // //         <p className="m-0 flex items-center gap-1.5 text-xs text-faint">
// // // //           <span className="size-1.5 rounded-full bg-ok" /> Connexion sécurisée · accès sur invitation de l&apos;administrateur
// // // //         </p>
// // // //       </div>
// // // //     </main>
// // // //   );
// // // // }
// // // // src/app/login/page.tsx
// // // "use client";

// // // import { Suspense, useEffect, useState } from "react";
// // // import { useRouter, useSearchParams } from "next/navigation";
// // // import { Logo } from "@/components/Logo";
// // // import { Alert, Button, Field, Input, PasswordInput } from "@/components/my-ui";

// // // function LoginForm() {
// // //   const router = useRouter();
// // //   const params = useSearchParams();
// // //   const [email, setEmail] = useState("");
// // //   const [password, setPassword] = useState("");
// // //   const [busy, setBusy] = useState(false);
// // //   const [error, setError] = useState("");
// // //   const next = params.get("next") || "/admin";

// // //   // Déjà connecté : on va directement à l'application
// // //   useEffect(() => {
// // //     fetch("/api/session", { cache: "no-store" }).then((r) => {
// // //       if (r.ok) router.replace(next);
// // //     });
// // //   }, [router, next]);

// // //   async function submit(e: React.FormEvent) {
// // //     e.preventDefault();
// // //     setBusy(true);
// // //     setError("");
// // //     try {
// // //       const res = await fetch("/api/auth/login", {
// // //         method: "POST",
// // //         headers: { "Content-Type": "application/json" },
// // //         body: JSON.stringify({ email, password }),
// // //       });
// // //       const json = (await res.json().catch(() => ({}))) as { error?: string };
// // //       if (!res.ok) {
// // //         setError(json.error || "Connexion impossible.");
// // //         setBusy(false);
// // //         return;
// // //       }
// // //       window.location.replace(next);
// // //     } catch {
// // //       setError("Serveur injoignable. Vérifiez votre réseau.");
// // //       setBusy(false);
// // //     }
// // //   }

// // //   return (
// // //     <form onSubmit={submit} className="flex flex-col gap-5">
// // //       {error && <Alert tone="bad">{error}</Alert>}

// // //       <Field label="Adresse e-mail">
// // //         <Input
// // //           type="email"
// // //           autoComplete="username"
// // //           autoFocus
// // //           required
// // //           value={email}
// // //           onChange={(e) => setEmail(e.target.value)}
// // //           placeholder="nom@domaine.com"
// // //         />
// // //       </Field>

// // //       <Field label="Mot de passe">
// // //         <PasswordInput
// // //           autoComplete="current-password"
// // //           value={password}
// // //           onChange={setPassword}
// // //           meter={false}
// // //         />
// // //       </Field>

// // //       <Button type="submit" size="lg" loading={busy} className="mt-1 w-full font-medium">
// // //         Se connecter
// // //       </Button>
// // //     </form>
// // //   );
// // // }

// // // export default function LoginPage() {
// // //   return (
// // //     <main className="grid min-h-dvh w-full grid-cols-1 bg-page text-ink lg:grid-cols-12">
// // //       {/* Colonne éditoriale (desktop) */}
// // //       <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-card/60 p-10 lg:col-span-5 xl:col-span-4 lg:flex">
// // //         <div
// // //           aria-hidden
// // //           className="pointer-events-none absolute inset-0 opacity-45"
// // //           style={{
// // //             backgroundImage: "radial-gradient(var(--line-strong) 1px, transparent 1px)",
// // //             backgroundSize: "24px 24px",
// // //           }}
// // //         />
// // //         <div
// // //           aria-hidden
// // //           className="pointer-events-none absolute -bottom-24 -left-24 size-80 rounded-full opacity-20 blur-3xl"
// // //           style={{ background: "var(--accent)" }}
// // //         />

// // //         <div className="relative z-10">
// // //           <Logo className="h-9" />
// // //         </div>

// // //         <div className="relative z-10 max-w-sm space-y-3">
// // //           <p className="text-xs font-medium uppercase tracking-widest text-muted">
// // //             Espace d&apos;administration
// // //           </p>
// // //           <h2 className="text-2xl font-semibold tracking-tight leading-snug">
// // //             Pilotez vos invitations en toute simplicité.
// // //           </h2>
// // //           <p className="text-sm leading-relaxed text-muted">
// // //             Accédez à votre tableau de bord pour suivre les statuts, envoyer des accès et gérer vos membres.
// // //           </p>
// // //         </div>

// // //         <div className="relative z-10 flex items-center gap-2 text-xs text-faint">
// // //           <span className="size-2 rounded-full bg-ok" />
// // //           <span>Accès réservé sur invitation</span>
// // //         </div>
// // //       </aside>

// // //       {/* Colonne formulaire */}
// // //       <section className="flex flex-1 flex-col items-center justify-center px-5 py-12 lg:col-span-7 xl:col-span-8">
// // //         <div className="w-full max-w-[24rem] animate-pop-in">
// // //           {/* Logo visible sur mobile / tablette */}
// // //           <div className="mb-8 flex justify-center lg:hidden">
// // //             <Logo vertical className="h-20" />
// // //           </div>

// // //           <div className="rounded-2xl border border-line bg-card p-6 shadow-sm sm:p-8">
// // //             <div className="mb-6 space-y-1.5">
// // //               <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
// // //                 Connexion
// // //               </h1>
// // //               <p className="text-sm text-muted">
// // //                 Saisissez vos identifiants pour continuer.
// // //               </p>
// // //             </div>

// // //             <Suspense fallback={<div className="h-44 animate-pulse rounded-xl bg-page/60" />}>
// // //               <LoginForm />
// // //             </Suspense>
// // //           </div>

// // //           <p className="mt-5 text-center text-xs text-faint">
// // //             Session sécurisée · Besoin d&apos;un accès ? Contactez un administrateur.
// // //           </p>
// // //         </div>
// // //       </section>
// // //     </main>
// // //   );
// // // }

// // // src/app/login/page.tsx
// // "use client";

// // import { Suspense, useEffect, useState } from "react";
// // import Image from "next/image";
// // import { useRouter, useSearchParams } from "next/navigation";
// // import { Logo } from "@/components/Logo";
// // import { Alert, Button, Field, Input, PasswordInput } from "@/components/my-ui";

// // /* Couleur de la colonne de droite : à changer ici */
// // const PANEL_COLOR = "#EFEBE3";
// // const PANEL_TEXT = "#1f2937";

// // /* Neutralise le fond que les navigateurs appliquent aux champs auto-remplis. */
// // const AUTOFILL_RESET = `
// // .login-form input:-webkit-autofill,
// // .login-form input:-webkit-autofill:hover,
// // .login-form input:-webkit-autofill:focus,
// // .login-form input:-webkit-autofill:active {
// //   -webkit-text-fill-color: currentColor !important;
// //   caret-color: currentColor;
// //   background-color: transparent !important;
// //   background-clip: text !important;
// //   transition: background-color 600000s 0s, color 600000s 0s !important;
// // }
// // .login-form input:autofill {
// //   background-color: transparent !important;
// //   color: inherit !important;
// // }
// // `;

// // function LoginForm() {
// //   const router = useRouter();
// //   const params = useSearchParams();
// //   const [email, setEmail] = useState("");
// //   const [password, setPassword] = useState("");
// //   const [busy, setBusy] = useState(false);
// //   const [error, setError] = useState("");
// //   const next = params.get("next") || "/admin";

// //   // Déjà connecté : on va directement à l'application
// //   useEffect(() => {
// //     fetch("/api/session", { cache: "no-store" }).then((r) => {
// //       if (r.ok) router.replace(next);
// //     });
// //   }, [router, next]);

// //   async function submit(e: React.FormEvent) {
// //     e.preventDefault();
// //     setBusy(true);
// //     setError("");
// //     try {
// //       const res = await fetch("/api/auth/login", {
// //         method: "POST",
// //         headers: { "Content-Type": "application/json" },
// //         body: JSON.stringify({ email, password }),
// //       });
// //       const json = (await res.json().catch(() => ({}))) as { error?: string };
// //       if (!res.ok) {
// //         setError(json.error || "Connexion impossible.");
// //         setBusy(false);
// //         return;
// //       }
// //       window.location.replace(next);
// //     } catch {
// //       setError("Serveur injoignable. Vérifiez votre réseau.");
// //       setBusy(false);
// //     }
// //   }

// //   return (
// //     <form onSubmit={submit} className="login-form flex flex-col gap-4">
// //       <style>{AUTOFILL_RESET}</style>
// //       {error && <Alert tone="bad">{error}</Alert>}
// //       <Field label="E-mail">
// //         <Input
// //           type="email"
// //           autoComplete="username"
// //           autoFocus
// //           required
// //           value={email}
// //           onChange={(e) => setEmail(e.target.value)}
// //           placeholder="vous@exemple.com"
// //         />
// //       </Field>
// //       <Field label="Mot de passe">
// //         <PasswordInput
// //           autoComplete="current-password"
// //           value={password}
// //           onChange={setPassword}
// //           meter={false}
// //         />
// //       </Field>
// //       <Button type="submit" size="lg" loading={busy} className="mt-2 w-full">
// //         Se connecter
// //       </Button>
// //     </form>
// //   );
// // }

// // export default function LoginPage() {
// //   return (
// //     <main className="grid min-h-dvh lg:grid-cols-2">
// //       {/* Colonne gauche : blanche, tout aligné sur le même bord gauche */}
// //       <section className="flex min-h-dvh justify-center bg-white px-6 sm:px-12">
// //         <div className="flex w-full max-w-sm flex-col py-8 sm:py-10">
// //           <header>
// //             <Logo className="h-10 w-auto" />
// //           </header>

// //           <div className="flex flex-1 flex-col justify-center py-10">
// //             <p className="m-0 mb-3 text-xs font-medium uppercase tracking-[0.14em] text-muted">
// //               Espace d&apos;administration
// //             </p>
// //             <h1 className="m-0 mb-2 text-[28px] font-semibold leading-tight tracking-tight sm:text-[32px]">
// //               Connexion
// //             </h1>
// //             <p className="m-0 mb-8 text-[15px] text-muted">
// //               Connectez-vous pour gérer vos invitations.
// //             </p>
// //             <Suspense>
// //               <LoginForm />
// //             </Suspense>
// //           </div>

// //           <footer className="flex items-center gap-2 text-[13px] text-faint">
// //             <span className="size-1.5 rounded-full bg-ok" />
// //             Accès réservé sur invitation
// //           </footer>
// //         </div>
// //       </section>

// //       {/* Colonne droite : couleur unie + alliances dorées */}
// //       <aside
// //         className="hidden items-center justify-center p-16 lg:flex"
// //         style={{ background: PANEL_COLOR, color: PANEL_TEXT }}
// //       >
// //         <div className="flex max-w-md flex-col items-center text-center">
// //           <Image
// //             src="/ring-gold.png"
// //             alt=""
// //             width={1464}
// //             height={388}
// //             priority
// //             className="mb-10 h-auto w-full max-w-[26rem]"
// //           />
// //           <h2 className="m-0 mb-4 text-4xl font-semibold leading-tight tracking-tight">
// //             Pilotez vos invitations en toute simplicité.
// //           </h2>
// //           <p className="m-0 text-base" style={{ opacity: 0.65 }}>
// //             Accédez à votre tableau de bord pour suivre les statuts, envoyer des accès et gérer vos membres.
// //           </p>
// //         </div>
// //       </aside>
// //     </main>
// //   );
// // }

// // src/app/login/page.tsx
// "use client";

// import { Suspense, useEffect, useState } from "react";
// import Image from "next/image";
// import { useRouter, useSearchParams } from "next/navigation";
// import { Logo } from "@/components/Logo";
// import { Alert, Button, Field, Input, PasswordInput } from "@/components/my-ui";

// /* Couleurs du beige (page entière sur mobile, colonne de droite sur desktop) */
// const PANEL_COLOR = "#EFEBE3";
// const PANEL_TEXT = "#1f2937";

// /* Neutralise le fond que les navigateurs appliquent aux champs auto-remplis. */
// const AUTOFILL_RESET = `
// .login-form input:-webkit-autofill,
// .login-form input:-webkit-autofill:hover,
// .login-form input:-webkit-autofill:focus,
// .login-form input:-webkit-autofill:active {
//   -webkit-text-fill-color: currentColor !important;
//   caret-color: currentColor;
//   background-color: transparent !important;
//   background-clip: text !important;
//   transition: background-color 600000s 0s, color 600000s 0s !important;
// }
// .login-form input:autofill {
//   background-color: transparent !important;
//   color: inherit !important;
// }
// `;

// function LoginForm() {
//   const router = useRouter();
//   const params = useSearchParams();
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [busy, setBusy] = useState(false);
//   const [error, setError] = useState("");
//   const next = params.get("next") || "/admin";

//   // Déjà connecté : on va directement à l'application
//   useEffect(() => {
//     fetch("/api/session", { cache: "no-store" }).then((r) => {
//       if (r.ok) router.replace(next);
//     });
//   }, [router, next]);

//   async function submit(e: React.FormEvent) {
//     e.preventDefault();
//     setBusy(true);
//     setError("");
//     try {
//       const res = await fetch("/api/auth/login", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ email, password }),
//       });
//       const json = (await res.json().catch(() => ({}))) as { error?: string };
//       if (!res.ok) {
//         setError(json.error || "Connexion impossible.");
//         setBusy(false);
//         return;
//       }
//       window.location.replace(next);
//     } catch {
//       setError("Serveur injoignable. Vérifiez votre réseau.");
//       setBusy(false);
//     }
//   }

//   return (
//     <form onSubmit={submit} className="login-form flex flex-col gap-4">
//       <style>{AUTOFILL_RESET}</style>
//       {error && <Alert tone="bad">{error}</Alert>}
//       <Field label="E-mail">
//         <Input
//           type="email"
//           autoComplete="username"
//           autoFocus
//           required
//           value={email}
//           onChange={(e) => setEmail(e.target.value)}
//           placeholder="vous@exemple.com"
//         />
//       </Field>
//       <Field label="Mot de passe">
//         <PasswordInput
//           autoComplete="current-password"
//           value={password}
//           onChange={setPassword}
//           meter={false}
//         />
//       </Field>
//       <Button type="submit" size="lg" loading={busy} className="mt-2 w-full">
//         Se connecter
//       </Button>
//     </form>
//   );
// }

// export default function LoginPage() {
//   return (
//     <main
//       className="grid min-h-dvh lg:grid-cols-2"
//       style={{ "--panel": PANEL_COLOR, "--panel-text": PANEL_TEXT } as React.CSSProperties}
//     >
//       {/* Colonne gauche : tout beige sur mobile, blanche sur desktop */}
//       <section className="flex min-h-dvh justify-center bg-[var(--panel)] px-6 sm:px-12 lg:bg-white">
//         <div className="flex w-full max-w-sm flex-col py-8 sm:py-10">
//           {/* Logo : toujours aligné avec le formulaire */}
//           <header>
//             <Logo className="h-9 w-auto lg:h-10" />
//           </header>

//           {/* Alliances dorées : mobile uniquement */}
       

//           <div className="flex flex-1 flex-col justify-center py-8 lg:py-10">
//             <p className="m-0 mb-3 text-xs font-medium uppercase tracking-[0.14em] text-muted">
//               Espace d&apos;administration
//             </p>
//             <h1 className="m-0 mb-2 text-[28px] font-semibold leading-tight tracking-tight sm:text-[32px]">
//               Connexion
//             </h1>
//             <p className="m-0 mb-8 text-[15px] text-muted">
//               Connectez-vous pour gérer vos invitations.
//             </p>
//             <Suspense>
//               <LoginForm />
//             </Suspense>
//           </div>

//           <footer className="flex items-center gap-2 text-[13px] text-faint">
//             <span className="size-1.5 rounded-full bg-ok" />
//             Accès réservé sur invitation
//           </footer>
//         </div>
//       </section>

//       {/* Colonne droite : desktop uniquement, beige + alliances dorées */}
//       <aside
//         className="hidden items-center justify-center p-16 lg:flex"
//         style={{ background: "var(--panel)", color: "var(--panel-text)" }}
//       >
//         <div className="flex max-w-md flex-col items-center text-center">
//           <Image
//             src="/ring-gold.png"
//             alt=""
//             width={1464}
//             height={388}
//             priority
//             className="mb-10 h-auto w-full max-w-[26rem]"
//           />
//           <h2 className="m-0 mb-4 text-4xl font-semibold leading-tight tracking-tight">
//             Pilotez vos invitations en toute simplicité.
//           </h2>
//           <p className="m-0 text-base" style={{ opacity: 0.65 }}>
//             Accédez à votre tableau de bord pour suivre les statuts, envoyer des accès et gérer vos membres.
//           </p>
//         </div>
//       </aside>
//     </main>
//   );
// }

// src/app/login/page.tsx
"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/Logo";
import { Alert, Button, ButtonLink, Field, Input, PasswordInput } from "@/components/my-ui";

/* Couleurs du beige (colonne de droite sur desktop uniquement) */
const PANEL_COLOR = "#EFEBE3";
const PANEL_TEXT = "#1f2937";

/* Neutralise le fond que les navigateurs appliquent aux champs auto-remplis. */
const AUTOFILL_RESET = `
.login-form input:-webkit-autofill,
.login-form input:-webkit-autofill:hover,
.login-form input:-webkit-autofill:focus,
.login-form input:-webkit-autofill:active {
  -webkit-text-fill-color: currentColor !important;
  caret-color: currentColor;
  background-color: transparent !important;
  background-clip: text !important;
  transition: background-color 600000s 0s, color 600000s 0s !important;
}
.login-form input:autofill {
  background-color: transparent !important;
  color: inherit !important;
}
`;

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const next = params.get("next") || "/admin";

  // Déjà connecté : on va directement à l'application
  useEffect(() => {
    fetch("/api/session", { cache: "no-store" }).then((r) => {
      if (r.ok) router.replace(next);
    });
  }, [router, next]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Connexion impossible.");
        setBusy(false);
        return;
      }
      window.location.replace(next);
    } catch {
      setError("Serveur injoignable. Vérifiez votre réseau.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="login-form flex flex-col gap-4 text-left">
      <style>{AUTOFILL_RESET}</style>
      {error && <Alert tone="bad">{error}</Alert>}
      <Field label="E-mail">
        <Input
          type="email"
          autoComplete="username"
          autoFocus
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="vous@exemple.com"
        />
      </Field>
      <Field label="Mot de passe">
        <PasswordInput
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          meter={false}
        />
      </Field>
      <Button type="submit" size="lg" loading={busy} className="mt-2 w-full">
        Se connecter
      </Button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main
      className="grid min-h-dvh lg:grid-cols-2"
      style={{ "--panel": PANEL_COLOR, "--panel-text": PANEL_TEXT } as React.CSSProperties}
    >
      {/* Colonne gauche : blanche partout, tout centré sur mobile, aligné à gauche sur desktop */}
      <section className="flex min-h-dvh bg-white p-3 sm:p-5 lg:p-0">
        {/* Cadre doré fin : mobile uniquement */}
        <div className="flex w-full justify-center border border-[#C9A24B] px-6 sm:px-12 lg:border-0">
        <div className="flex w-full max-w-sm flex-col items-center py-8 text-center sm:py-10 lg:items-stretch lg:text-left">
          {/* Logo : centré sur mobile, aligné avec le formulaire sur desktop */}
          <header className="flex w-full justify-center lg:justify-start">
            <Logo className="h-9 w-auto lg:h-10" />
          </header>

          <div className="flex w-full flex-1 flex-col justify-center py-8 lg:py-10">
            <p className="m-0 mb-3 text-xs font-medium uppercase tracking-[0.14em] text-muted">
              Espace d&apos;administration
            </p>
            <h1 className="m-0 mb-2 text-[28px] font-semibold leading-tight tracking-tight sm:text-[32px]">
              Connexion
            </h1>
            <p className="m-0 mb-8 text-[15px] text-muted">
              Connectez-vous pour gérer vos invitations.
            </p>
            <Suspense>
              <LoginForm />
            </Suspense>
            {/* Accueil du jour J : vrai chargement de page (pas <Link>), nécessaire au mode hors ligne */}
            <ButtonLink href="/accueil" variant="secondary" size="lg" icon="users" className="mt-3 w-full">
              Accueil invités
            </ButtonLink>
          </div>

          {/* Footer : centré sur mobile, à gauche sur desktop */}
          <footer className="flex w-full items-center justify-center gap-2 text-[13px] text-faint lg:justify-start">
            <span className="size-1.5 rounded-full bg-ok" />
            Accès réservé sur invitation
          </footer>

          {/* Alliances dorées : mobile uniquement */}
          <Image
            src="/ring-gold.png"
            alt=""
            width={1464}
            height={388}
            priority
            className="mx-auto mt-8 h-auto w-full max-w-[16rem] lg:hidden"
          />
        </div>
        </div>
      </section>

      {/* Colonne droite : desktop uniquement, beige + alliances dorées */}
      <aside
        className="hidden items-center justify-center p-16 lg:flex"
        style={{ background: "var(--panel)", color: "var(--panel-text)" }}
      >
        <div className="flex max-w-md flex-col items-center text-center">
          <Image
            src="/ring-gold.png"
            alt=""
            width={1464}
            height={388}
            priority
            className="mb-10 h-auto w-full max-w-[26rem]"
          />
          <h2 className="m-0 mb-4 text-4xl font-semibold leading-tight tracking-tight">
            Pilotez vos invitations en toute simplicité.
          </h2>
          <p className="m-0 text-base" style={{ opacity: 0.65 }}>
            Accédez à votre tableau de bord pour suivre les statuts, envoyer des accès et gérer vos membres.
          </p>
        </div>
      </aside>
    </main>
  );
}