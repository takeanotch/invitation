// // src/components/admin/AdminShell.tsx
// "use client";

// import Link from "next/link";
// import { usePathname, useRouter } from "next/navigation";
// import { useState, type ReactNode } from "react";
// import {
//   Alert,
//   Avatar,
//   Badge,
//   Drawer,
//   DropdownMenu,
//   Icon,
//   IconButton,
//   MenuItem,
//   MenuSeparator,
//   NavGroup,
//   NavItem,
//   ThemeToggle,
//   buttonClass,
//   initials,
//   type IconName,
// } from "@/components/my-ui";
// import { cn } from "@/components/my-ui/lib/utils";
// import { DataProvider, useStore } from "@/lib/store";
// import { authFetch } from "@/lib/api";
// import { Logo } from "@/components/Logo";
// import { NavProgress } from "./NavProgress";
// import { ROLE_LABEL, ROLE_TONE } from "@/lib/roles";
// import { coupleName, formatWeddingDate } from "@/lib/utils";
// import { MyAccountDialog } from "./MyAccountDialog";

// type NavEntry = { href: string; label: string; icon: IconName; need: "any" | "manage" | "admin" };

// const MAIN: NavEntry[] = [
//   { href: "/admin", label: "Tableau de bord", icon: "grid", need: "any" },
//   { href: "/admin/invitations", label: "Invitations", icon: "mail", need: "manage" },
//   { href: "/admin/tables", label: "Tables", icon: "table", need: "manage" },
//   { href: "/admin/accueil", label: "Accueil jour J", icon: "check-double", need: "manage" },
// ];
// const ADMIN: NavEntry[] = [
//   { href: "/admin/comptes", label: "Comptes", icon: "users", need: "admin" },
//   { href: "/admin/parametres", label: "Paramètres", icon: "settings", need: "manage" },
// ];

// export function AdminShell({ children }: { children: ReactNode }) {
//   return (
//     <DataProvider>
//       <Shell>{children}</Shell>
//     </DataProvider>
//   );
// }

// function Shell({ children }: { children: ReactNode }) {
//   const path = usePathname();
//   const router = useRouter();
//   const { me, canManage, isAdmin, settings, error, invitations } = useStore();
//   const [navOpen, setNavOpen] = useState(false);
//   const [accountOpen, setAccountOpen] = useState(false);

//   const allowed = (n: NavEntry) => n.need === "any" || (n.need === "manage" ? canManage : isAdmin);
//   const isActive = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
//   const mine = me ? invitations.filter((i) => i.created_by === me.id).length : 0;

//   async function logout() {
//     await authFetch("/api/auth/logout", { method: "POST" });
//     window.location.replace("/login");
//   }

//   const go = (href: string) => (e: React.MouseEvent) => {
//     e.preventDefault();
//     setNavOpen(false);
//     router.push(href);
//   };

//   const nav = (
//     <div className="flex flex-col gap-5">
//       <NavGroup label="Mariage">
//         {MAIN.filter(allowed).map((n) => (
//           <NavItem
//             key={n.href}
//             href={n.href}
//             icon={n.icon}
//             current={isActive(n.href)}
//             onClick={go(n.href)}
//             count={n.href === "/admin/invitations" && invitations.length ? invitations.length : undefined}
//           >
//             {n.label}
//           </NavItem>
//         ))}
//       </NavGroup>
//       {ADMIN.some(allowed) && (
//         <NavGroup label={isAdmin ? "Administration" : "Réglages"}>
//           {ADMIN.filter(allowed).map((n) => (
//             <NavItem key={n.href} href={n.href} icon={n.icon} current={isActive(n.href)} onClick={go(n.href)}>
//               {n.label}
//             </NavItem>
//           ))}
//         </NavGroup>
//       )}
//     </div>
//   );

//   const brand = (
//     <div className="flex min-w-0 flex-col gap-2 px-1">
//       <Logo className="h-8" />
//       <div className="min-w-0 border-t border-line-soft pt-2">
//         <span className="ui-trunc text-[13px] font-semibold">{coupleName(settings)}</span>
//         <span className="ui-trunc text-xs capitalize text-muted">{formatWeddingDate(settings)}</span>
//       </div>
//     </div>
//   );

//   return (
//     <div className="flex min-h-dvh">
//       {/* ─── Menu latéral (ordinateur) ─── */}
//       <aside className="ui-no-print sticky top-0 hidden h-dvh w-[248px] flex-none flex-col gap-5 overflow-y-auto border-r border-line bg-card p-3 lg:flex">
//         <div className="pt-1">{brand}</div>
//         {nav}
//         {canManage && (
//           <div className="mt-auto flex flex-col gap-2 rounded-lg border border-line bg-head p-3">
//             <span className="text-[13px] font-semibold">Aperçu de l&apos;invitation</span>
//             <span className="text-xs text-muted">Telle que vos invités la reçoivent.</span>
//             <a href="/apercu" target="_blank" rel="noopener" className={buttonClass({ variant: "secondary", size: "sm" })}>
//               <Icon name="eye" size={14} /> Ouvrir l&apos;aperçu
//             </a>
//           </div>
//         )}
//       </aside>

//       <div className="flex min-w-0 flex-1 flex-col">
//         {/* ─── En-tête ─── */}
//         <header className="ui-no-print sticky top-0 z-20 flex h-14 flex-none items-center gap-2 border-b border-line bg-[var(--header)] px-3 backdrop-blur sm:px-5">
//           <IconButton icon="menu" label="Ouvrir le menu" size={36} className="lg:hidden" onClick={() => setNavOpen(true)} />
//           <div className="min-w-0 lg:hidden"><Logo className="h-7" /></div>

//           <div className="ml-auto flex items-center gap-1.5">
//             {canManage && (
//               <a href="/apercu" target="_blank" rel="noopener" className={cn(buttonClass({ variant: "ghost", size: "md" }), "max-sm:hidden")}>
//                 <Icon name="eye" size={15} /> Aperçu
//               </a>
//             )}
//             <ThemeToggle />
//             {canManage && (
//               <Link
//                 href="/admin/parametres"
//                 aria-label="Paramètres"
//                 data-tip="Paramètres"
//                 className={cn(
//                   "inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-soft hover:text-ink",
//                   isActive("/admin/parametres") && "bg-accent-100 text-accent-700",
//                 )}
//               >
//                 <Icon name="settings" size={18} />
//               </Link>
//             )}
//             <DropdownMenu
//               label="Mon compte"
//               trigger={(p) => (
//                 <button {...p} type="button" className="flex h-9 cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent pl-1 pr-2 hover:bg-soft">
//                   <Avatar initials={initials(me?.full_name || me?.email || "?")} tone="accent" size="sm" />
//                   <span className="hidden min-w-0 flex-col text-left leading-4 sm:flex">
//                     <span className="ui-trunc max-w-[140px] text-[13px] font-semibold">{me?.full_name || me?.email}</span>
//                     <span className="text-[11px] text-muted">{me ? ROLE_LABEL[me.role] : ""}</span>
//                   </span>
//                   <Icon name="down" size={14} className="text-muted" />
//                 </button>
//               )}
//             >
//               {(close) => (
//                 <>
//                   <div className="flex flex-col gap-1 px-2.5 pb-2 pt-1.5">
//                     <span className="ui-trunc text-[13px] font-semibold">{me?.full_name || "—"}</span>
//                     <span className="ui-trunc text-xs text-muted">{me?.email}</span>
//                     {me && (
//                       <span className="mt-1 flex items-center gap-1.5">
//                         <Badge tone={ROLE_TONE[me.role]} size="sm">
//                           {ROLE_LABEL[me.role]}
//                         </Badge>
//                         {canManage && <span className="text-[11px] text-muted">{mine} invitation{mine > 1 ? "s" : ""} créée{mine > 1 ? "s" : ""}</span>}
//                       </span>
//                     )}
//                   </div>
//                   <MenuSeparator />
//                   <MenuItem
//                     icon="user"
//                     onSelect={() => {
//                       close();
//                       setAccountOpen(true);
//                     }}
//                   >
//                     Mon compte
//                   </MenuItem>
//                   {canManage && (
//                     <MenuItem
//                       icon="settings"
//                       onSelect={() => {
//                         close();
//                         router.push("/admin/parametres");
//                       }}
//                     >
//                       Paramètres
//                     </MenuItem>
//                   )}
//                   <MenuSeparator />
//                   <MenuItem icon="left" danger onSelect={logout}>
//                     Se déconnecter
//                   </MenuItem>
//                 </>
//               )}
//             </DropdownMenu>
//           </div>
//         </header>

//         {error && (
//           <div className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6">
//             <Alert tone="bad" title="Base de données">
//               {error}
//             </Alert>
//           </div>
//         )}

//         <main className="min-w-0 flex-1">{children}</main>
//         <NavProgress />
//       </div>

//       {/* ─── Menu (téléphone) ─── */}
//       <Drawer open={navOpen} onClose={() => setNavOpen(false)} aria-label="Menu">
//         <div className="flex items-center justify-between gap-2 border-b border-line p-3">
//           {brand}
//           <IconButton icon="x" label="Fermer le menu" onClick={() => setNavOpen(false)} />
//         </div>
//         <div className="flex-1 overflow-y-auto p-3">{nav}</div>
//         {canManage && (
//           <div className="border-t border-line p-3">
//             <a href="/apercu" target="_blank" rel="noopener" className={cn(buttonClass({ variant: "secondary", size: "md" }), "w-full")}>
//               <Icon name="eye" size={15} /> Aperçu de l&apos;invitation
//             </a>
//           </div>
//         )}
//       </Drawer>

//       <MyAccountDialog open={accountOpen} onClose={() => setAccountOpen(false)} />
//     </div>
//   );
// }
// src/components/admin/AdminShell.tsx
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Alert,
  Avatar,
  Badge,
  Drawer,
  DropdownMenu,
  Icon,
  IconButton,
  MenuItem,
  MenuSeparator,
  NavGroup,
  NavItem,
  ThemeToggle,
  buttonClass,
  initials,
  type IconName,
} from "@/components/my-ui";
import { cn } from "@/components/my-ui/lib/utils";
import { DataProvider, useStore } from "@/lib/store";
import { authFetch } from "@/lib/api";
import { Logo } from "@/components/Logo";
import { NavProgress } from "./NavProgress";
import { ROLE_LABEL, ROLE_TONE } from "@/lib/roles";
import { coupleName, formatWeddingDate } from "@/lib/utils";
import { MyAccountDialog } from "./MyAccountDialog";

// any = tout le monde · manage = admin + client · admin = admin seulement · notclient = tout le monde sauf les clients
type NavEntry = { href: string; label: string; icon: IconName; need: "any" | "manage" | "admin" | "notclient" };

const MAIN: NavEntry[] = [
  { href: "/admin", label: "Tableau de bord", icon: "grid", need: "any" },
  { href: "/admin/invitations", label: "Invitations", icon: "mail", need: "manage" },
  { href: "/admin/tables", label: "Tables", icon: "table", need: "manage" },
  // Accueil jour J : pas pour les clients
  { href: "/admin/accueil", label: "Accueil jour J", icon: "check-double", need: "notclient" },
];
const ADMIN: NavEntry[] = [
  { href: "/admin/comptes", label: "Comptes", icon: "users", need: "admin" },
  // Import Excel des tables et des invités (avec aperçu avant d'enregistrer)
  { href: "/admin/import", label: "Import Excel", icon: "upload", need: "admin" },
  // Paramètres : réservés à l'admin
  { href: "/admin/parametres", label: "Paramètres", icon: "settings", need: "admin" },
];

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <DataProvider>
      <Shell>{children}</Shell>
    </DataProvider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { me, canManage, isAdmin, settings, error, invitations } = useStore();
  const [navOpen, setNavOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const isClient = me?.role === "client";
  const allowed = (n: NavEntry) => {
    if (n.need === "any") return true;
    if (n.need === "manage") return canManage;
    if (n.need === "notclient") return !isClient;
    return isAdmin;
  };
  const isActive = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  const mine = me ? invitations.filter((i) => i.created_by === me.id).length : 0;

  async function logout() {
    await authFetch("/api/auth/logout", { method: "POST" });
    window.location.replace("/login");
  }

  const go = (href: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setNavOpen(false);
    router.push(href);
  };

  const nav = (
    <div className="flex flex-col gap-5">
      <NavGroup label="Mariage">
        {MAIN.filter(allowed).map((n) => (
          <NavItem
            key={n.href}
            href={n.href}
            icon={n.icon}
            current={isActive(n.href)}
            onClick={go(n.href)}
            count={n.href === "/admin/invitations" && invitations.length ? invitations.length : undefined}
          >
            {n.label}
          </NavItem>
        ))}
      </NavGroup>
      {ADMIN.some(allowed) && (
        <NavGroup label="Administration">
          {ADMIN.filter(allowed).map((n) => (
            <NavItem key={n.href} href={n.href} icon={n.icon} current={isActive(n.href)} onClick={go(n.href)}>
              {n.label}
            </NavItem>
          ))}
        </NavGroup>
      )}
    </div>
  );

  const brand = (
    <div className="flex min-w-0 flex-col gap-2 px-1">
      <Logo className="h-8" />
      <div className="min-w-0 border-t border-line-soft pt-2">
        <span className="ui-trunc text-[13px] font-semibold">{coupleName(settings)}</span>
        <span className="ui-trunc text-xs capitalize text-muted">{formatWeddingDate(settings)}</span>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh">
      {/* ─── Menu latéral (ordinateur) ─── */}
      <aside className="ui-no-print sticky top-0 hidden h-dvh w-[248px] flex-none flex-col gap-5 overflow-y-auto border-r border-line bg-card p-3 lg:flex">
        <div className="pt-1">{brand}</div>
        {nav}
        {canManage && (
          <div className="mt-auto flex flex-col gap-2 rounded-lg border border-line bg-head p-3">
            <span className="text-[13px] font-semibold">Aperçu de l&apos;invitation</span>
            <span className="text-xs text-muted">Telle que vos invités la reçoivent.</span>
            <a href="/apercu" target="_blank" rel="noopener" className={buttonClass({ variant: "secondary", size: "sm" })}>
              <Icon name="eye" size={14} /> Ouvrir l&apos;aperçu
            </a>
          </div>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* ─── En-tête ─── */}
        <header className="ui-no-print sticky top-0 z-20 flex h-14 flex-none items-center gap-2 border-b border-line bg-[var(--header)] px-3 backdrop-blur sm:px-5">
          <IconButton icon="menu" label="Ouvrir le menu" size={36} className="lg:hidden" onClick={() => setNavOpen(true)} />
          <div className="min-w-0 lg:hidden"><Logo className="h-7" /></div>

          <div className="ml-auto flex items-center gap-1.5">
            {canManage && (
              <a href="/apercu" target="_blank" rel="noopener" className={cn(buttonClass({ variant: "ghost", size: "md" }), "max-sm:hidden")}>
                <Icon name="eye" size={15} /> Aperçu
              </a>
            )}
            <ThemeToggle />
            {isAdmin && (
              <Link
                href="/admin/parametres"
                aria-label="Paramètres"
                data-tip="Paramètres"
                className={cn(
                  "inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-soft hover:text-ink",
                  isActive("/admin/parametres") && "bg-accent-100 text-accent-700",
                )}
              >
                <Icon name="settings" size={18} />
              </Link>
            )}
            <DropdownMenu
              label="Mon compte"
              trigger={(p) => (
                <button {...p} type="button" className="flex h-9 cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent pl-1 pr-2 hover:bg-soft">
                  <Avatar initials={initials(me?.full_name || me?.email || "?")} tone="accent" size="sm" />
                  <span className="hidden min-w-0 flex-col text-left leading-4 sm:flex">
                    <span className="ui-trunc max-w-[140px] text-[13px] font-semibold">{me?.full_name || me?.email}</span>
                    <span className="text-[11px] text-muted">{me ? ROLE_LABEL[me.role] : ""}</span>
                  </span>
                  <Icon name="down" size={14} className="text-muted" />
                </button>
              )}
            >
              {(close) => (
                <>
                  <div className="flex flex-col gap-1 px-2.5 pb-2 pt-1.5">
                    <span className="ui-trunc text-[13px] font-semibold">{me?.full_name || "—"}</span>
                    <span className="ui-trunc text-xs text-muted">{me?.email}</span>
                    {me && (
                      <span className="mt-1 flex items-center gap-1.5">
                        <Badge tone={ROLE_TONE[me.role]} size="sm">
                          {ROLE_LABEL[me.role]}
                        </Badge>
                        {canManage && <span className="text-[11px] text-muted">{mine} invitation{mine > 1 ? "s" : ""} créée{mine > 1 ? "s" : ""}</span>}
                      </span>
                    )}
                  </div>
                  <MenuSeparator />
                  <MenuItem
                    icon="user"
                    onSelect={() => {
                      close();
                      setAccountOpen(true);
                    }}
                  >
                    Mon compte
                  </MenuItem>
                  {isAdmin && (
                    <MenuItem
                      icon="settings"
                      onSelect={() => {
                        close();
                        router.push("/admin/parametres");
                      }}
                    >
                      Paramètres
                    </MenuItem>
                  )}
                  <MenuSeparator />
                  <MenuItem icon="left" danger onSelect={logout}>
                    Se déconnecter
                  </MenuItem>
                </>
              )}
            </DropdownMenu>
          </div>
        </header>

        {error && (
          <div className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6">
            <Alert tone="bad" title="Base de données">
              {error}
            </Alert>
          </div>
        )}

        <main className="min-w-0 flex-1">{children}</main>
        <NavProgress />
      </div>

      {/* ─── Menu (téléphone) ─── */}
      <Drawer open={navOpen} onClose={() => setNavOpen(false)} aria-label="Menu">
        <div className="flex items-center justify-between gap-2 border-b border-line p-3">
          {brand}
          <IconButton icon="x" label="Fermer le menu" onClick={() => setNavOpen(false)} />
        </div>
        <div className="flex-1 overflow-y-auto p-3">{nav}</div>
        {canManage && (
          <div className="border-t border-line p-3">
            <a href="/apercu" target="_blank" rel="noopener" className={cn(buttonClass({ variant: "secondary", size: "md" }), "w-full")}>
              <Icon name="eye" size={15} /> Aperçu de l&apos;invitation
            </a>
          </div>
        )}
      </Drawer>

      <MyAccountDialog open={accountOpen} onClose={() => setAccountOpen(false)} />
    </div>
  );
}