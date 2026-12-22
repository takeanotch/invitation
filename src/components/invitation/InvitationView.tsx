

// "use client";

// import { useEffect, useMemo, useRef, useState } from "react";
// import type { Settings } from "@/lib/types";
// import { PROGRAMME_ICONS } from "@/lib/icons";
// import { qrMatrix } from "@/lib/qr";
// import { JOURS, MOIS, formatDay, pad } from "@/lib/utils";

// export type GuestInfo = {
//   name: string;
//   places: number;
//   code: string;
//   tableName: string | null;
// };

// const HEART =
//   '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.5-9.2C1.1 8.4 3.3 5 6.7 5c2 0 3.6 1.1 4.3 2.6h2C13.7 6.1 15.3 5 17.3 5c3.4 0 5.6 3.4 4.2 6.8C19.5 16.4 12 21 12 21z"/></svg>';
// const PIN =
//   '<svg viewBox="0 0 24 24"><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" stroke-linejoin="round"/><path d="M9 4v13.5M15 6.5V20"/></svg>';

// function Orn() {
//   return (
//     <div className="orn">
//       <svg viewBox="0 0 220 24">
//         <path d="M2 12h70c10 0 14-8 22-8s10 8 16 8 8-8 16-8 12 8 22 8h70" />
//         <path d="M110 4l5 8-5 8-5-8z" className="f" />
//         <circle cx="84" cy="12" r="1.6" className="f" />
//         <circle cx="136" cy="12" r="1.6" className="f" />
//       </svg>
//     </div>
//   );
// }

// const CORNER = "M2 44V14C2 7 7 2 14 2h30M8 38V18c0-6 4-10 10-10h20M2 2l8 8";

// function TableTag({ label, name }: { label: string; name: string }) {
//   return (
//     <div className="table-tag">
//       <svg viewBox="0 0 24 24">
//         <path d="M5 11h14M7 11v9M17 11v9M4 7h16l-1 4H5z" />
//       </svg>
//       {label} · <b>{name}</b>
//     </div>
//   );
// }

// export function InvitationView({ s, guest, track }: { s: Settings; guest: GuestInfo; track: boolean }) {
//   const [Y, M, D] = s.date.split("-").map(Number);
//   const [hh, mm] = s.heure.split(":").map(Number);
//   const target = new Date(Y, M - 1, D, hh || 0, mm || 0);
//   const couple = `${s.mariee} & ${s.marie}`;
//   const placesTxt = guest.places > 0 ? `Valable pour ${guest.places} personne${guest.places > 1 ? "s" : ""}` : "";
//   const showTable = s.afficherTable && !!guest.tableName;

//   /* ---- Écran d'ouverture : loader dans l'enveloppe, puis la carte sort ---- */
//   const [ready, setReady] = useState(false);
//   const [introHidden, setIntroHidden] = useState(false);
//   useEffect(() => {
//     document.documentElement.style.overflow = "hidden";
//     const t0 = performance.now();
//     let started = false;
//     const timers: ReturnType<typeof setTimeout>[] = [];
//     const start = () => {
//       if (started) return;
//       started = true;
//       const wait = Math.max(0, 400 - (performance.now() - t0)); // loader visible au moins 0,4 s
//       timers.push(
//         setTimeout(() => {
//           setReady(true);
//           timers.push(
//             setTimeout(() => {
//               setIntroHidden(true);
//               document.documentElement.style.overflow = "";
//             }, 2900),
//           );
//         }, wait),
//       );
//     };
//     const fonts: Promise<unknown> = document.fonts
//       ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))])
//       : Promise.resolve();
//     fonts.then(start); // on n'attend plus le chargement de toutes les images
//     timers.push(setTimeout(start, 3000)); // sécurité
//     return () => {
//       timers.forEach(clearTimeout);
//       document.documentElement.style.overflow = "";
//     };
//   }, []);

//   const skipIntro = () => {
//     setReady(true);
//     setIntroHidden(true);
//     document.documentElement.style.overflow = "";
//   };

//   /* ---- Suivi d'ouverture (ignoré en aperçu) ---- */
//   useEffect(() => {
//     if (!track || !guest.code) return;
//     const key = `opened-${guest.code}`;
//     try {
//       if (sessionStorage.getItem(key)) return;
//       sessionStorage.setItem(key, "1");
//     } catch {}
//     fetch("/api/open", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ code: guest.code }),
//       keepalive: true,
//     }).catch(() => {});
//   }, [track, guest.code]);

//   /* ---- Calendrier ---- */
//   const cal = useMemo(() => {
//     const first = (new Date(Y, M - 1, 1).getDay() + 6) % 7; // lundi = 0
//     const nDays = new Date(Y, M, 0).getDate();
//     const cells: { d: number | null; cls: string }[] = [];
//     for (let i = 0; i < first; i++) cells.push({ d: null, cls: "d" });
//     for (let d = 1; d <= nDays; d++) {
//       const col = (first + d - 1) % 7;
//       cells.push({ d, cls: d === D ? "d day" : col >= 5 ? "d we" : "d" });
//     }
//     return cells;
//   }, [Y, M, D]);

//   /* ---- QR (encode le code unique à 6 chiffres) ---- */
//   const qr = useMemo(() => qrMatrix(guest.code || "000000"), [guest.code]);
//   const [locked, setLocked] = useState(s.qrVerrouilleAvantJourJ);
//   useEffect(() => {
//     const jourJ = new Date(Y, M - 1, D, 0, 0);
//     setLocked(s.qrVerrouilleAvantJourJ && new Date() < jourJ);
//   }, [s.qrVerrouilleAvantJourJ, Y, M, D]);

//   /* ---- Télécharger le pass (image PNG) ---- */
//   const stdImg = useRef<HTMLImageElement>(null);
//   async function downloadPass() {
//     try {
//       await document.fonts.ready;
//     } catch {}
//     const ff = (cls: string, fallback: string) => {
//       const el = document.querySelector(`.inv ${cls}`);
//       return el ? getComputedStyle(el).fontFamily : fallback;
//     };
//     const fCorm = ff(".names2", "Georgia, serif");
//     const fCinzel = ff(".caps", "serif");
//     const fScript = ff(".script", "cursive");
//     const W = 900,
//       H = 1400,
//       cv = document.createElement("canvas");
//     cv.width = W;
//     cv.height = H;
//     const x = cv.getContext("2d")!;
//     const bg = x.createLinearGradient(0, 0, 0, H);
//     bg.addColorStop(0, "#1c0b05");
//     bg.addColorStop(1, "#0c0604");
//     x.fillStyle = bg;
//     x.fillRect(0, 0, W, H);
//     const gl = x.createRadialGradient(W * 0.7, 180, 10, W * 0.7, 180, 560);
//     gl.addColorStop(0, "rgba(255,122,26,.45)");
//     gl.addColorStop(1, "rgba(255,122,26,0)");
//     x.fillStyle = gl;
//     x.fillRect(0, 0, W, H);
//     x.strokeStyle = "rgba(227,169,95,.6)";
//     x.lineWidth = 2;
//     x.strokeRect(28, 28, W - 56, H - 56);
//     x.textAlign = "center";
//     let y = 120;
//     const img = stdImg.current;
//     if (img && img.naturalWidth) {
//       const iw = 420,
//         ih = (iw * img.naturalHeight) / img.naturalWidth;
//       try {
//         x.drawImage(img, (W - iw) / 2, 70, iw, ih);
//       } catch {}
//       y = 70 + ih + 60;
//     }
//     x.fillStyle = "#f5e8da";
//     x.font = `600 40px ${fCorm}`;
//     x.fillText(couple.toUpperCase(), W / 2, y, W - 120);
//     y += 50;
//     x.fillStyle = "#bfa08a";
//     x.font = `26px ${fCinzel}`;
//     x.fillText(`${pad(D)} / ${pad(M)} / ${Y}  ·  ${s.heure.replace(":", "h")}`, W / 2, y);
//     y += 80;
//     const size = 420,
//       cell = size / qr.n,
//       qx = (W - size) / 2,
//       qy = y;
//     x.fillStyle = "#f8efe2";
//     x.beginPath();
//     if (x.roundRect) x.roundRect(qx - 30, qy - 30, size + 60, size + 60, 24);
//     else x.rect(qx - 30, qy - 30, size + 60, size + 60);
//     x.fill();
//     x.fillStyle = "#140905";
//     for (let r = 0; r < qr.n; r++)
//       for (let c = 0; c < qr.n; c++) if (qr.dark(r, c)) x.fillRect(qx + c * cell, qy + r * cell, Math.ceil(cell), Math.ceil(cell));
//     y = qy + size + 100;
//     x.fillStyle = "#e3a95f";
//     x.font = `22px ${fCinzel}`;
//     x.fillText("INVITÉ(E)", W / 2, y);
//     y += 70;
//     x.fillStyle = "#f6cf8e";
//     x.font = `64px ${fScript}`;
//     x.fillText(guest.name, W / 2, y, W - 120);
//     y += 60;
//     x.fillStyle = "#f5e8da";
//     x.font = `28px ${fCinzel}`;
//     x.fillText(
//       `${guest.places} PLACE${guest.places > 1 ? "S" : ""}  ·  CODE ${guest.code}${showTable ? `  ·  ${s.textes.tableLabel.toUpperCase()} ${guest.tableName!.toUpperCase()}` : ""}`,
//       W / 2,
//       y
//     );
//     cv.toBlob((b) => {
//       if (!b) return;
//       const a = document.createElement("a");
//       a.href = URL.createObjectURL(b);
//       a.download = `pass-${guest.name.replace(/\s+/g, "-")}.png`;
//       a.click();
//     });
//   }

//   /* ---- Télécharger l'invitation (image PNG, sans QR) ---- */
//   async function downloadInvitation() {
//     try {
//       await document.fonts.ready;
//     } catch {}
//     const ff = (cls: string, fallback: string) => {
//       const el = document.querySelector(`.inv ${cls}`);
//       return el ? getComputedStyle(el).fontFamily : fallback;
//     };
//     const fCorm = ff(".names2", "Georgia, serif");
//     const fCinzel = ff(".caps", "serif");
//     const fScript = ff(".script", "cursive");
//     const W = 900,
//       H = 1560,
//       cv = document.createElement("canvas");
//     cv.width = W;
//     cv.height = H;
//     const x = cv.getContext("2d")!;
//     const rr = (a: number, b: number, w: number, h: number, r: number) => {
//       x.beginPath();
//       if (x.roundRect) x.roundRect(a, b, w, h, r);
//       else x.rect(a, b, w, h);
//     };
//     rr(0, 0, W, H, 56);
//     x.clip(); // coins arrondis pour toute l'image
//     const bg = x.createLinearGradient(0, 0, 0, H);
//     bg.addColorStop(0, "#1c0b05");
//     bg.addColorStop(1, "#0c0604");
//     x.fillStyle = bg;
//     x.fillRect(0, 0, W, H);
//     x.strokeStyle = "rgba(227,169,95,.6)";
//     x.lineWidth = 2;
//     rr(28, 28, W - 56, H - 56, 34);
//     x.stroke();
//     x.textAlign = "center";
//     const loadImg = (src: string) =>
//       new Promise<HTMLImageElement | null>((res) => {
//         const im = new Image();
//         im.crossOrigin = "anonymous";
//         im.onload = () => res(im);
//         im.onerror = () => res(null);
//         im.src = src;
//       });
//     const photo = s.medias.photo ? await loadImg(s.medias.photo) : null;
//     let y = 170;
//     x.fillStyle = "#e3a95f";
//     x.font = `90px ${fScript}`;
//     x.fillText("Invitation", W / 2, y, W - 120);
//     y += 50;
//     if (photo && photo.naturalWidth) {
//       const pw = 440,
//         ph = 440,
//         px = (W - pw) / 2,
//         py = y;
//       const sc = Math.max(pw / photo.naturalWidth, ph / photo.naturalHeight);
//       const sw = pw / sc,
//         sh = ph / sc;
//       x.save();
//       x.beginPath();
//       x.arc(px + pw / 2, py + ph / 2, pw / 2, 0, Math.PI * 2);
//       x.clip();
//       try {
//         x.drawImage(photo, (photo.naturalWidth - sw) / 2, (photo.naturalHeight - sh) * 0.25, sw, sh, px, py, pw, ph);
//       } catch {}
//       x.restore();
//       x.strokeStyle = "rgba(227,169,95,.7)";
//       x.lineWidth = 2;
//       x.beginPath();
//       x.arc(px + pw / 2, py + ph / 2, pw / 2, 0, Math.PI * 2);
//       x.stroke();
//       y = py + ph + 80;
//     } else {
//       y += 50;
//     }
//     x.fillStyle = "#f5e8da";
//     x.font = `600 46px ${fCorm}`;
//     x.fillText(couple.toUpperCase(), W / 2, y, W - 120);
//     y += 55;
//     x.fillStyle = "#bfa08a";
//     x.font = `28px ${fCinzel}`;
//     x.fillText(`${JOURS[target.getDay()]} ${D} ${MOIS[M - 1]} ${Y}  ·  ${s.heure.replace(":", "h")}`.toUpperCase(), W / 2, y, W - 120);
//     y += 85;
//     x.fillStyle = "#e3a95f";
//     x.font = `22px ${fCinzel}`;
//     x.fillText(s.textes.introLabel.toUpperCase(), W / 2, y, W - 120);
//     y += 80;
//     x.fillStyle = "#f6cf8e";
//     x.font = `70px ${fScript}`;
//     x.fillText(guest.name, W / 2, y, W - 120);
//     y += 50;
//     x.fillStyle = "#f5e8da";
//     x.font = `26px ${fCinzel}`;
//     if (placesTxt) {
//       x.fillText(placesTxt.toUpperCase(), W / 2, y, W - 120);
//       y += 45;
//     }
//     if (showTable) {
//       x.fillText(`${s.textes.tableLabel.toUpperCase()} · ${guest.tableName!.toUpperCase()}`, W / 2, y, W - 120);
//       y += 45;
//     }
//     y += 60;
//     x.fillStyle = "#e3a95f";
//     x.font = `26px ${fCinzel}`;
//     x.fillText(s.textes.salleKicker.toUpperCase(), W / 2, y, W - 120);
//     y += 60;
//     x.fillStyle = "#f5e8da";
//     x.font = `600 54px ${fCorm}`;
//     x.fillText(s.salle.nom, W / 2, y, W - 100);
//     y += 50;
//     x.fillStyle = "#bfa08a";
//     x.font = `34px ${fCorm}`;
//     x.fillText(s.salle.adresse, W / 2, y, W - 100);
//     const by = H - 190;
//     x.strokeStyle = "rgba(227,169,95,.45)";
//     x.lineWidth = 1;
//     x.beginPath();
//     x.moveTo(W / 2 - 140, by - 60);
//     x.lineTo(W / 2 + 140, by - 60);
//     x.stroke();
//     x.fillStyle = "#e3a95f";
//     x.font = `22px ${fCinzel}`;
//     x.fillText("CODE D'ENTRÉE", W / 2, by, W - 120);
//     x.fillStyle = "#f6cf8e";
//     x.font = `600 64px ${fCorm}`;
//     x.fillText(guest.code, W / 2, by + 75, W - 120);
//     cv.toBlob((b) => {
//       if (!b) return;
//       const a = document.createElement("a");
//       a.href = URL.createObjectURL(b);
//       a.download = `invitation-${guest.name.replace(/[^\w-]+/g, "-")}.png`;
//       a.click();
//     });
//   }

//   const mapsHref =
//     s.salle.lienMaps ||
//     `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.salle.nom + ", " + s.salle.adresse)}`;

//   return (
//     <div className={`inv${s.cadre ? " cadre" : ""}`}>
//       {/* ===================== ÉCRAN D'OUVERTURE ===================== */}
//       <div id="intro" className={`${ready ? "ready" : ""} ${introHidden ? "hide" : ""}`} onClick={skipIntro}>

//   <div className="env-stage">
//     <div className="env">
      
//       <svg className="env-svg back" viewBox="0 0 320 345" aria-hidden="true">
//         <defs>
//           <linearGradient id="eBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b0c06"/><stop offset="1" stopColor="#2a140a"/></linearGradient>
//           <linearGradient id="eFlap" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#2e160a"/><stop offset="1" stopColor="#4a250f"/></linearGradient>
//           <linearGradient id="eIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8e2f3a"/><stop offset="1" stopColor="#5c1620"/></linearGradient>
//           <linearGradient id="eInBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3d0c14"/><stop offset="1" stopColor="#6a1d28"/></linearGradient>
//           <filter id="eGrain" x="0" y="0" width="100%" height="100%">
//             <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4" result="n"/>
//             <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 .82  0 0 0 0 .6  0 0 0 .035 0" result="g"/>
//             <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/>
//             <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="gi"/></feMerge>
//           </filter>
//           <filter id="eBlur"><feGaussianBlur stdDeviation="6"/></filter>
//         </defs>
//         <ellipse cx="160" cy="338" rx="150" ry="9" fill="#000" opacity=".65" filter="url(#eBlur)"/>
//         <g filter="url(#eGrain)">
//           <path d="M0 125 L148 14 Q160 5 172 14 L320 125 Z" fill="url(#eFlap)"/>
//           <rect x="0" y="125" width="320" height="220" rx="6" fill="url(#eBody)"/>
//         </g>
//         <path d="M17 125 L150 26 Q160 19 170 26 L303 125 Z" fill="url(#eIn)"/>
//         <path d="M17 125 L150 26 Q160 19 170 26 L303 125" fill="none" stroke="#c98a6a" strokeWidth=".8" opacity=".7"/>
//         <path d="M0 125 L148 14 Q160 5 172 14 L320 125" fill="none" stroke="#e3a95f" strokeWidth=".7" opacity=".45"/>
//         <rect x="10" y="132" width="300" height="112" fill="url(#eInBack)"/>
//       </svg>

//       <div className="letter">
//         <div className="letter-in">
//           <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", height: "100%" }}>
//             <svg viewBox="0 0 120 12" width="90" height="9" fill="none" stroke="#8a5a20" strokeWidth="1" aria-hidden="true">
//               <path d="M0 6h46M74 6h46" />
//               <path d="M60 1l5 5-5 5-5-5z" fill="#8a5a20" />
//             </svg>
//             <div className="names2" style={{ color: "#8a5a20", fontSize: 30, fontWeight: 600, letterSpacing: 2, textTransform: "none", textAlign: "center", margin: 0 }}>
//               Invitation
//             </div>
//             <div className="caps" style={{ color: "#8a5a20", fontSize: 11, letterSpacing: 2, textTransform: "uppercase", textAlign: "center" }}>
//               {`${D} ${MOIS[M - 1]} ${Y}`}
//             </div>
//             <svg viewBox="0 0 24 24" width="14" height="14" fill="#8a5a20" aria-hidden="true">
//               <path d="M12 21s-7.5-4.6-9.5-9.2C1.1 8.4 3.3 5 6.7 5c2 0 3.6 1.1 4.3 2.6h2C13.7 6.1 15.3 5 17.3 5c3.4 0 5.6 3.4 4.2 6.8C19.5 16.4 12 21 12 21z" />
//             </svg>
//           </div>
//         </div>
//       </div>

      
//       <svg className="env-svg front" viewBox="0 0 320 345" aria-hidden="true">
//         <defs>
//           <linearGradient id="eL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#42200c"/><stop offset="1" stopColor="#2b1308"/></linearGradient>
//           <linearGradient id="eR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#2c1308"/><stop offset="1" stopColor="#1c0b04"/></linearGradient>
//           <linearGradient id="eB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#52270f"/><stop offset="1" stopColor="#2e1408"/></linearGradient>
//           <filter id="eShadow" x="-10%" y="-20%" width="120%" height="140%"><feDropShadow dx="0" dy="-2" stdDeviation="3" floodColor="#000" floodOpacity=".55"/></filter>
//           <filter id="eGrain2" x="0" y="0" width="100%" height="100%">
//             <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="9" result="n"/>
//             <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 .82  0 0 0 0 .6  0 0 0 .035 0" result="g"/>
//             <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/>
//             <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="gi"/></feMerge>
//           </filter>
//           <linearGradient id="eEdge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#e3a95f" stopOpacity=".2"/><stop offset=".5" stopColor="#f6cf8e"/><stop offset="1" stopColor="#e3a95f" stopOpacity=".2"/></linearGradient>
//         </defs>
//         <g filter="url(#eGrain2)">
//           <path d="M0 127 L146 236 Q156 243 146 250 L0 345 Z" fill="url(#eL)" filter="url(#eShadow)"/>
//           <path d="M320 127 L174 236 Q164 243 174 250 L320 345 Z" fill="url(#eR)" filter="url(#eShadow)"/>
//           <path d="M3 345 L144 226 Q160 214 176 226 L317 345 Z" fill="url(#eB)" filter="url(#eShadow)"/>
//         </g>
//         <path d="M0 127 L146 236" stroke="#e3a95f" strokeWidth=".8" opacity=".55" fill="none"/>
//         <path d="M320 127 L174 236" stroke="#e3a95f" strokeWidth=".8" opacity=".55" fill="none"/>
//         <path d="M3 345 L144 226 Q160 214 176 226 L317 345" stroke="url(#eEdge)" strokeWidth="1" fill="none"/>
//         <path d="M.5 126 V338.5 Q.5 344.5 6.5 344.5 H313.5 Q319.5 344.5 319.5 338.5 V126" fill="none" stroke="#e3a95f" strokeWidth=".8" opacity=".45"/>
//       </svg>

      
//         <div className="env-loader" aria-label="Chargement">
//           <div className="spin">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
//           <div className="loader-txt caps">Chargement…</div>
//         </div>
//       </div>
//       <div className="env-guest named">
//         <div className="intro-label caps">{s.textes.introLabel}</div>
//         <div className="text-3xl caps">{guest.name}</div>
//         <div className="intro-places caps">{placesTxt}</div>
//       </div>
//       <button
//         type="button"
//         onClick={skipIntro}
//         style={{ position: "absolute", bottom: 22, left: "50%", transform: "translateX(-50%)", background: "none", border: 0, color: "#e3a95f", opacity: 0.7, fontSize: 12, letterSpacing: 2, textTransform: "uppercase", cursor: "pointer", zIndex: 5 }}
//       >
//         Passer
//       </button>
//     </div>
//   </div>

//       {introHidden && (
//         <button
//           type="button"
//           aria-label="Télécharger l'invitation"
//           title="Télécharger l'invitation"
//           onClick={downloadInvitation}
//           style={{ position: "fixed", top: 14, right: 14, zIndex: 50, width: 42, height: 42, borderRadius: "50%", border: "1px solid rgba(227,169,95,.6)", background: "rgba(20,9,5,.75)", color: "#e3a95f", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", backdropFilter: "blur(6px)" }}
//         >
//           <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
//             <path d="M12 3v12M7 10l5 5 5-5M4 20h16" />
//           </svg>
//         </button>
//       )}

//       <main className="card">
//         <svg className="corner c-tl" viewBox="0 0 46 46"><path d={CORNER} /></svg>
//         <svg className="corner c-tr" viewBox="0 0 46 46"><path d={CORNER} /></svg>
//         <svg className="corner c-bl" viewBox="0 0 46 46"><path d={CORNER} /></svg>
//         <svg className="corner c-br" viewBox="0 0 46 46"><path d={CORNER} /></svg>

//         {/* ===================== HERO ===================== */}
//         <header className="hero">
//           <div className="guest-bar">
//             <div className="lbl caps">{s.textes.introLabel}</div>
//             <div className="text caps">{guest.name}</div>
//             <div className="places caps">{placesTxt}</div>
//             {showTable && <TableTag label={s.textes.tableLabel} name={guest.tableName!} />}
//           </div>

//           <div className="photo">
//             {/* eslint-disable-next-line @next/next/no-img-element */}
//             <img src={s.medias.photo} alt="Les futurs mariés" />
//             <div className="fade" />
//           </div>
//           <div className="photo-info">
//             {/* eslint-disable-next-line @next/next/no-img-element */}
//             <img ref={stdImg} className="std-img" src={s.medias.saveTheDate} alt="Save the date" crossOrigin="anonymous" />
//             <div className="names2">{couple}</div>
//             <div className="hr" style={{ margin: "12px auto 10px", width: "55%" }} dangerouslySetInnerHTML={{ __html: HEART }} />
//             <div className="date2">{`${pad(D)}/${pad(M)}/${Y}`}</div>
//             <div className="families-lbl script">{s.textes.familiesLbl}</div>
//             <div className="families">Familles {s.familles}</div>
//           </div>
//         </header>

//         {/* ===================== PETIT MESSAGE ===================== */}
//         <section className="message">
//           <div className="s-head">
//             <div className="kicker caps">{s.textes.messageKicker}</div>
//             <h2>{s.textes.messageTitre}</h2>
//           </div>
//           <div className="quote-mark">“</div>
//           <p>{s.message}</p>
//           <div className="verse">{s.verset}</div>
//           <div className="sign script">{couple}</div>
//         </section>

//         <Orn />

//         {/* ===================== PROGRAMME ===================== */}
//         <section style={{ paddingTop: 20 }}>
//           <div className="s-head">
//             <div className="kicker caps">{s.textes.progKicker}</div>
//             <h2>{s.textes.progTitre}</h2>
//           </div>
//           <div className="timeline">
//             {s.programme.map((p, i) => (
//               <div className="tl" key={i}>
//                 <div className="tl-icon">
//                   <svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: PROGRAMME_ICONS[p.icone] || PROGRAMME_ICONS.alliances }} />
//                 </div>
//                 <div className="tl-body">
//                   <div className="tl-time">{p.date ? `${formatDay(p.date)} · ${p.heure}` : p.heure}</div>
//                   <div className="tl-title">{p.titre}</div>
//                   <div className="tl-place">
//                     {p.lieu}
//                     {p.adresse && <small>{p.adresse}</small>}
//                   </div>
//                   {p.adresse && (
//                     <a
//                       className="tl-map"
//                       target="_blank"
//                       rel="noopener"
//                       href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.lieu + ", " + p.adresse)}`}
//                     >
//                       <span dangerouslySetInnerHTML={{ __html: PIN }} style={{ display: "inline-flex" }} />
//                       Google Maps
//                     </a>
//                   )}
//                 </div>
//               </div>
//             ))}
//           </div>
//         </section>

//         <Orn />

//         {/* ===================== SALLE ===================== */}
//         <div className="venue">
//           <div className="kicker caps">{s.textes.salleKicker}</div>
//           <div className="venue-name">{s.salle.nom}</div>
//           <div className="venue-addr">{s.salle.adresse}</div>
//           <a className="maps-btn" href={mapsHref} target="_blank" rel="noopener">
//             <svg viewBox="0 0 24 24">
//               <path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" fill="#f4dfb3" stroke="#3a1a08" strokeWidth="1.5" strokeLinejoin="round" />
//               <path d="M9 4v13.5M15 6.5V20" stroke="#3a1a08" strokeWidth="1.5" />
//               <path d="M5 15c2-1 3-4 6-4s4 3 8-1" fill="none" stroke="#c0392b" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="2 2" />
//             </svg>
//             {s.textes.mapsBtn}
//           </a>
//         </div>

//         <Orn />

//         {/* ===================== CALENDRIER ===================== */}
//         <section style={{ paddingTop: 20 }}>
//           <div className="s-head">
//             <div className="kicker caps">{s.textes.calKicker}</div>
//             <h2>{s.textes.calTitre}</h2>
//           </div>
//           <div className="cal-box">
//             <div className="cal-month">{MOIS[M - 1]}</div>
//             <div className="cal-year">{Y}</div>
//             <div className="cal-grid">
//               {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
//                 <div key={`dn${i}`} className="dn">
//                   {d}
//                 </div>
//               ))}
//               {cal.map((c, i) =>
//                 c.d === D ? (
//                   <div key={i} className={c.cls} dangerouslySetInnerHTML={{ __html: `${c.d}${HEART}` }} />
//                 ) : (
//                   <div key={i} className={c.cls}>
//                     {c.d ?? ""}
//                   </div>
//                 )
//               )}
//             </div>
//             <div className="cal-caption">
//               <b>{`${JOURS[target.getDay()]} ${D} ${MOIS[M - 1]} ${Y}`}</b>
//             </div>
//           </div>
//         </section>

//         <Orn />

//         {/* ===================== PASS QR ===================== */}
//         <div className="pass">
//           <div className="pass-top">
//             <div className="s-head" style={{ marginBottom: 10 }}>
//               <div className="kicker caps">{s.textes.passKicker}</div>
//               <h2>{s.textes.passTitre}</h2>
//             </div>
//             <p>{locked ? s.textes.qrMsgAvant : s.textes.qrMsgJourJ}</p>
//             <div className={`qr-wrap ${locked ? "locked" : ""}`}>
//               <div className="qr-frame">
//                 <svg viewBox={`0 0 ${qr.n} ${qr.n}`} shapeRendering="crispEdges">
//                   <path d={qr.d} fill="#140905" />
//                 </svg>
//               </div>
//               <div className="qr-lock">
//                 <svg viewBox="0 0 24 24">
//                   <rect x="5" y="11" width="14" height="10" rx="2" />
//                   <path d="M8 11V8a4 4 0 0 1 8 0v3" />
//                 </svg>
//               </div>
//             </div>
//           </div>
//           <div className="perfo" />
//           <div className="pass-bottom">
//             <div className="full">
//               <span>Invité(e)</span>
//               <b style={{ fontWeight: 500 }}>{guest.name}</b>
//             </div>
//             <div>
//               <span>Places</span>
//               <b style={{ fontWeight: 500 }}>{guest.places}</b>
//             </div>
//             <div>
//               <span>Référence</span>
//               <b className="ref" style={{ fontWeight: 500 }}>
//                 {guest.code}
//               </b>
//             </div>
//             {showTable && (
//               <div className="full">
//                 <span>{s.textes.tableLabel}</span>
//                 <b style={{ fontWeight: 500 }}>{guest.tableName}</b>
//               </div>
//             )}
//           </div>
//         </div>
//         {!locked && (
//           <div className="center" style={{ marginTop: 22 }}>
//             <button className="btn" onClick={downloadPass}>
//               <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
//                 <path d="M12 3v12M7 10l5 5 5-5M4 20h16" />
//               </svg>
//               {s.textes.telecharger}
//             </button>
//           </div>
//         )}

//         <footer>
//           <div className="script">{couple}</div>
//           <div className="tag caps">{s.hashtag}</div>
//         </footer>
//       </main>
//     </div>
//   );
// }

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Settings } from "@/lib/types";
import { PROGRAMME_ICONS } from "@/lib/icons";
import { qrMatrix } from "@/lib/qr";
import { JOURS, MOIS, formatDay, pad } from "@/lib/utils";

export type GuestInfo = {
  name: string;
  places: number;
  code: string;
  tableName: string | null;
};

const HEART =
  '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.5-9.2C1.1 8.4 3.3 5 6.7 5c2 0 3.6 1.1 4.3 2.6h2C13.7 6.1 15.3 5 17.3 5c3.4 0 5.6 3.4 4.2 6.8C19.5 16.4 12 21 12 21z"/></svg>';
const PIN =
  '<svg viewBox="0 0 24 24"><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" stroke-linejoin="round"/><path d="M9 4v13.5M15 6.5V20"/></svg>';

/* Minuscules, sans accents ni espaces superflus : « Réception » = « reception » */
const norm = (t?: string | null) =>
  (t ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

function Orn() {
  return (
    <div className="orn">
      <svg viewBox="0 0 220 24">
        <path d="M2 12h70c10 0 14-8 22-8s10 8 16 8 8-8 16-8 12 8 22 8h70" />
        <path d="M110 4l5 8-5 8-5-8z" className="f" />
        <circle cx="84" cy="12" r="1.6" className="f" />
        <circle cx="136" cy="12" r="1.6" className="f" />
      </svg>
    </div>
  );
}

const CORNER = "M2 44V14C2 7 7 2 14 2h30M8 38V18c0-6 4-10 10-10h20M2 2l8 8";

function TableTag({ label, name }: { label: string; name: string }) {
  return (
    <div className="table-tag">
      <svg viewBox="0 0 24 24">
        <path d="M5 11h14M7 11v9M17 11v9M4 7h16l-1 4H5z" />
      </svg>
      {label} · <b>{name}</b>
    </div>
  );
}

export function InvitationView({ s, guest, track }: { s: Settings; guest: GuestInfo; track: boolean }) {
  const [Y, M, D] = s.date.split("-").map(Number);
  const [hh, mm] = s.heure.split(":").map(Number);
  const target = new Date(Y, M - 1, D, hh || 0, mm || 0);
  const couple = `${s.mariee} & ${s.marie}`;
  const placesTxt = guest.places > 0 ? `Valable pour ${guest.places} personne${guest.places > 1 ? "s" : ""}` : "";
  const showTable = s.afficherTable && !!guest.tableName;

  /* ---- Écran d'ouverture : loader dans l'enveloppe, puis la carte sort ---- */
  const [ready, setReady] = useState(false);
  const [introHidden, setIntroHidden] = useState(false);
  useEffect(() => {
    document.documentElement.style.overflow = "hidden";
    const t0 = performance.now();
    let started = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const start = () => {
      if (started) return;
      started = true;
      const wait = Math.max(0, 400 - (performance.now() - t0)); // loader visible au moins 0,4 s
      timers.push(
        setTimeout(() => {
          setReady(true);
          timers.push(
            setTimeout(() => {
              setIntroHidden(true);
              document.documentElement.style.overflow = "";
            }, 2900),
          );
        }, wait),
      );
    };
    const fonts: Promise<unknown> = document.fonts
      ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))])
      : Promise.resolve();
    fonts.then(start); // on n'attend plus le chargement de toutes les images
    timers.push(setTimeout(start, 3000)); // sécurité
    return () => {
      timers.forEach(clearTimeout);
      document.documentElement.style.overflow = "";
    };
  }, []);

  const skipIntro = () => {
    setReady(true);
    setIntroHidden(true);
    document.documentElement.style.overflow = "";
  };

  /* ---- Suivi d'ouverture (ignoré en aperçu) ---- */
  useEffect(() => {
    if (!track || !guest.code) return;
    const key = `opened-${guest.code}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    fetch("/api/open", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: guest.code }),
      keepalive: true,
    }).catch(() => {});
  }, [track, guest.code]);

  /* ---- Calendrier ---- */
  const cal = useMemo(() => {
    const first = (new Date(Y, M - 1, 1).getDay() + 6) % 7; // lundi = 0
    const nDays = new Date(Y, M, 0).getDate();
    const cells: { d: number | null; cls: string }[] = [];
    for (let i = 0; i < first; i++) cells.push({ d: null, cls: "d" });
    for (let d = 1; d <= nDays; d++) {
      const col = (first + d - 1) % 7;
      cells.push({ d, cls: d === D ? "d day" : col >= 5 ? "d we" : "d" });
    }
    return cells;
  }, [Y, M, D]);

  /* ---- QR (encode le code unique à 6 chiffres) ---- */
  const qr = useMemo(() => qrMatrix(guest.code || "000000"), [guest.code]);
  const [locked, setLocked] = useState(s.qrVerrouilleAvantJourJ);
  useEffect(() => {
    const jourJ = new Date(Y, M - 1, D, 0, 0);
    setLocked(s.qrVerrouilleAvantJourJ && new Date() < jourJ);
  }, [s.qrVerrouilleAvantJourJ, Y, M, D]);

  /* ---- Télécharger le pass (image PNG) ---- */
  const stdImg = useRef<HTMLImageElement>(null);
  async function downloadPass() {
    try {
      await document.fonts.ready;
    } catch {}
    const ff = (cls: string, fallback: string) => {
      const el = document.querySelector(`.inv ${cls}`);
      return el ? getComputedStyle(el).fontFamily : fallback;
    };
    const fCorm = ff(".names2", "Georgia, serif");
    const fCinzel = ff(".caps", "serif");
    const fScript = ff(".script", "cursive");
    const W = 900,
      H = 1400,
      cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const x = cv.getContext("2d")!;
    const bg = x.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#1c0b05");
    bg.addColorStop(1, "#0c0604");
    x.fillStyle = bg;
    x.fillRect(0, 0, W, H);
    const gl = x.createRadialGradient(W * 0.7, 180, 10, W * 0.7, 180, 560);
    gl.addColorStop(0, "rgba(255,122,26,.45)");
    gl.addColorStop(1, "rgba(255,122,26,0)");
    x.fillStyle = gl;
    x.fillRect(0, 0, W, H);
    x.strokeStyle = "rgba(227,169,95,.6)";
    x.lineWidth = 2;
    x.strokeRect(28, 28, W - 56, H - 56);
    x.textAlign = "center";
    let y = 120;
    const img = stdImg.current;
    if (img && img.naturalWidth) {
      const iw = 420,
        ih = (iw * img.naturalHeight) / img.naturalWidth;
      try {
        x.drawImage(img, (W - iw) / 2, 70, iw, ih);
      } catch {}
      y = 70 + ih + 60;
    }
    x.fillStyle = "#f5e8da";
    x.font = `600 40px ${fCorm}`;
    x.fillText(couple.toUpperCase(), W / 2, y, W - 120);
    y += 50;
    x.fillStyle = "#bfa08a";
    x.font = `26px ${fCinzel}`;
    x.fillText(`${pad(D)} / ${pad(M)} / ${Y}  ·  ${s.heure.replace(":", "h")}`, W / 2, y);
    y += 80;
    const size = 420,
      cell = size / qr.n,
      qx = (W - size) / 2,
      qy = y;
    x.fillStyle = "#f8efe2";
    x.beginPath();
    if (x.roundRect) x.roundRect(qx - 30, qy - 30, size + 60, size + 60, 24);
    else x.rect(qx - 30, qy - 30, size + 60, size + 60);
    x.fill();
    x.fillStyle = "#140905";
    for (let r = 0; r < qr.n; r++)
      for (let c = 0; c < qr.n; c++) if (qr.dark(r, c)) x.fillRect(qx + c * cell, qy + r * cell, Math.ceil(cell), Math.ceil(cell));
    y = qy + size + 100;
    x.fillStyle = "#e3a95f";
    x.font = `22px ${fCinzel}`;
    x.fillText("INVITÉ(E)", W / 2, y);
    y += 70;
    x.fillStyle = "#f6cf8e";
    x.font = `64px ${fScript}`;
    x.fillText(guest.name, W / 2, y, W - 120);
    y += 60;
    x.fillStyle = "#f5e8da";
    x.font = `28px ${fCinzel}`;
    x.fillText(
      `${guest.places} PLACE${guest.places > 1 ? "S" : ""}  ·  CODE ${guest.code}${showTable ? `  ·  ${s.textes.tableLabel.toUpperCase()} ${guest.tableName!.toUpperCase()}` : ""}`,
      W / 2,
      y
    );
    cv.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `pass-${guest.name.replace(/\s+/g, "-")}.png`;
      a.click();
    });
  }

  /* ---- Télécharger l'invitation (image PNG, sans QR) ---- */
  async function downloadInvitation() {
    try {
      await document.fonts.ready;
    } catch {}
    const ff = (cls: string, fallback: string) => {
      const el = document.querySelector(`.inv ${cls}`);
      return el ? getComputedStyle(el).fontFamily : fallback;
    };
    const fCorm = ff(".names2", "Georgia, serif");
    const fCinzel = ff(".caps", "serif");
    const fScript = ff(".script", "cursive");
    const W = 900,
      H = 1560,
      cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const x = cv.getContext("2d")!;
    const rr = (a: number, b: number, w: number, h: number, r: number) => {
      x.beginPath();
      if (x.roundRect) x.roundRect(a, b, w, h, r);
      else x.rect(a, b, w, h);
    };
    rr(0, 0, W, H, 56);
    x.clip(); // coins arrondis pour toute l'image
    const bg = x.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#1c0b05");
    bg.addColorStop(1, "#0c0604");
    x.fillStyle = bg;
    x.fillRect(0, 0, W, H);
    x.strokeStyle = "rgba(227,169,95,.6)";
    x.lineWidth = 2;
    rr(28, 28, W - 56, H - 56, 34);
    x.stroke();
    x.textAlign = "center";
    const loadImg = (src: string) =>
      new Promise<HTMLImageElement | null>((res) => {
        const im = new Image();
        im.crossOrigin = "anonymous";
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = src;
      });
    const photo = s.medias.photo ? await loadImg(s.medias.photo) : null;
    let y = 170;
    x.fillStyle = "#e3a95f";
    x.font = `90px ${fScript}`;
    x.fillText("Invitation", W / 2, y, W - 120);
    y += 50;
    if (photo && photo.naturalWidth) {
      const pw = 440,
        ph = 440,
        px = (W - pw) / 2,
        py = y;
      const sc = Math.max(pw / photo.naturalWidth, ph / photo.naturalHeight);
      const sw = pw / sc,
        sh = ph / sc;
      x.save();
      x.beginPath();
      x.arc(px + pw / 2, py + ph / 2, pw / 2, 0, Math.PI * 2);
      x.clip();
      try {
        x.drawImage(photo, (photo.naturalWidth - sw) / 2, (photo.naturalHeight - sh) * 0.25, sw, sh, px, py, pw, ph);
      } catch {}
      x.restore();
      x.strokeStyle = "rgba(227,169,95,.7)";
      x.lineWidth = 2;
      x.beginPath();
      x.arc(px + pw / 2, py + ph / 2, pw / 2, 0, Math.PI * 2);
      x.stroke();
      y = py + ph + 80;
    } else {
      y += 50;
    }
    x.fillStyle = "#f5e8da";
    x.font = `600 46px ${fCorm}`;
    x.fillText(couple.toUpperCase(), W / 2, y, W - 120);
    y += 55;
    x.fillStyle = "#bfa08a";
    x.font = `28px ${fCinzel}`;
    x.fillText(`${JOURS[target.getDay()]} ${D} ${MOIS[M - 1]} ${Y}  ·  ${s.heure.replace(":", "h")}`.toUpperCase(), W / 2, y, W - 120);
    y += 85;
    x.fillStyle = "#e3a95f";
    x.font = `22px ${fCinzel}`;
    x.fillText(s.textes.introLabel.toUpperCase(), W / 2, y, W - 120);
    y += 80;
    x.fillStyle = "#f6cf8e";
    x.font = `70px ${fScript}`;
    x.fillText(guest.name, W / 2, y, W - 120);
    y += 50;
    x.fillStyle = "#f5e8da";
    x.font = `26px ${fCinzel}`;
    if (placesTxt) {
      x.fillText(placesTxt.toUpperCase(), W / 2, y, W - 120);
      y += 45;
    }
    if (showTable) {
      x.fillText(`${s.textes.tableLabel.toUpperCase()} · ${guest.tableName!.toUpperCase()}`, W / 2, y, W - 120);
      y += 45;
    }
    y += 60;
    x.fillStyle = "#e3a95f";
    x.font = `26px ${fCinzel}`;
    x.fillText(s.textes.salleKicker.toUpperCase(), W / 2, y, W - 120);
    y += 60;
    x.fillStyle = "#f5e8da";
    x.font = `600 54px ${fCorm}`;
    x.fillText(s.salle.nom, W / 2, y, W - 100);
    y += 50;
    x.fillStyle = "#bfa08a";
    x.font = `34px ${fCorm}`;
    x.fillText(s.salle.adresse, W / 2, y, W - 100);
    const by = H - 190;
    x.strokeStyle = "rgba(227,169,95,.45)";
    x.lineWidth = 1;
    x.beginPath();
    x.moveTo(W / 2 - 140, by - 60);
    x.lineTo(W / 2 + 140, by - 60);
    x.stroke();
    x.fillStyle = "#e3a95f";
    x.font = `22px ${fCinzel}`;
    x.fillText("CODE D'ENTRÉE", W / 2, by, W - 120);
    x.fillStyle = "#f6cf8e";
    x.font = `600 64px ${fCorm}`;
    x.fillText(guest.code, W / 2, by + 75, W - 120);
    cv.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `invitation-${guest.name.replace(/[^\w-]+/g, "-")}.png`;
      a.click();
    });
  }

  const mapsHref =
    s.salle.lienMaps ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.salle.nom + ", " + s.salle.adresse)}`;

  /* Bouton Google Maps du programme : soirée / réception uniquement (pas l'église ni la commune) */
  const isReception = (p: Settings["programme"][number]) =>
    norm(p.titre).includes("soiree") ||
    norm(p.titre).includes("reception") ||
    norm(p.icone).includes("reception") ||
    (!!norm(s.salle.nom) && norm(p.lieu) === norm(s.salle.nom));

  return (
    <div className={`inv${s.cadre ? " cadre" : ""}`}>
      {/* ===================== ÉCRAN D'OUVERTURE ===================== */}
      <div id="intro" className={`${ready ? "ready" : ""} ${introHidden ? "hide" : ""}`} onClick={skipIntro}>

  <div className="env-stage">
    <div className="env">
      
      <svg className="env-svg back" viewBox="0 0 320 345" aria-hidden="true">
        <defs>
          <linearGradient id="eBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b0c06"/><stop offset="1" stopColor="#2a140a"/></linearGradient>
          <linearGradient id="eFlap" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#2e160a"/><stop offset="1" stopColor="#4a250f"/></linearGradient>
          <linearGradient id="eIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8e2f3a"/><stop offset="1" stopColor="#5c1620"/></linearGradient>
          <linearGradient id="eInBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3d0c14"/><stop offset="1" stopColor="#6a1d28"/></linearGradient>
          <filter id="eGrain" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4" result="n"/>
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 .82  0 0 0 0 .6  0 0 0 .035 0" result="g"/>
            <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/>
            <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="gi"/></feMerge>
          </filter>
          <filter id="eBlur"><feGaussianBlur stdDeviation="6"/></filter>
        </defs>
        <ellipse cx="160" cy="338" rx="150" ry="9" fill="#000" opacity=".65" filter="url(#eBlur)"/>
        <g filter="url(#eGrain)">
          <path d="M0 125 L148 14 Q160 5 172 14 L320 125 Z" fill="url(#eFlap)"/>
          <rect x="0" y="125" width="320" height="220" rx="6" fill="url(#eBody)"/>
        </g>
        <path d="M17 125 L150 26 Q160 19 170 26 L303 125 Z" fill="url(#eIn)"/>
        <path d="M17 125 L150 26 Q160 19 170 26 L303 125" fill="none" stroke="#c98a6a" strokeWidth=".8" opacity=".7"/>
        <path d="M0 125 L148 14 Q160 5 172 14 L320 125" fill="none" stroke="#e3a95f" strokeWidth=".7" opacity=".45"/>
        <rect x="10" y="132" width="300" height="112" fill="url(#eInBack)"/>
      </svg>

      <div className="letter">
        <div className="letter-in">
          <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", height: "100%" }}>
            <svg viewBox="0 0 120 12" width="90" height="9" fill="none" stroke="#8a5a20" strokeWidth="1" aria-hidden="true">
              <path d="M0 6h46M74 6h46" />
              <path d="M60 1l5 5-5 5-5-5z" fill="#8a5a20" />
            </svg>
            <div className="names2" style={{ color: "#8a5a20", fontSize: 30, fontWeight: 600, letterSpacing: 2, textTransform: "none", textAlign: "center", margin: 0 }}>
              Invitation
            </div>
            <div className="caps" style={{ color: "#8a5a20", fontSize: 11, letterSpacing: 2, textTransform: "uppercase", textAlign: "center" }}>
              {`${D} ${MOIS[M - 1]} ${Y}`}
            </div>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="#8a5a20" aria-hidden="true">
              <path d="M12 21s-7.5-4.6-9.5-9.2C1.1 8.4 3.3 5 6.7 5c2 0 3.6 1.1 4.3 2.6h2C13.7 6.1 15.3 5 17.3 5c3.4 0 5.6 3.4 4.2 6.8C19.5 16.4 12 21 12 21z" />
            </svg>
          </div>
        </div>
      </div>

      
      <svg className="env-svg front" viewBox="0 0 320 345" aria-hidden="true">
        <defs>
          <linearGradient id="eL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#42200c"/><stop offset="1" stopColor="#2b1308"/></linearGradient>
          <linearGradient id="eR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#2c1308"/><stop offset="1" stopColor="#1c0b04"/></linearGradient>
          <linearGradient id="eB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#52270f"/><stop offset="1" stopColor="#2e1408"/></linearGradient>
          <filter id="eShadow" x="-10%" y="-20%" width="120%" height="140%"><feDropShadow dx="0" dy="-2" stdDeviation="3" floodColor="#000" floodOpacity=".55"/></filter>
          <filter id="eGrain2" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="9" result="n"/>
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 .82  0 0 0 0 .6  0 0 0 .035 0" result="g"/>
            <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/>
            <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="gi"/></feMerge>
          </filter>
          <linearGradient id="eEdge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#e3a95f" stopOpacity=".2"/><stop offset=".5" stopColor="#f6cf8e"/><stop offset="1" stopColor="#e3a95f" stopOpacity=".2"/></linearGradient>
        </defs>
        <g filter="url(#eGrain2)">
          <path d="M0 127 L146 236 Q156 243 146 250 L0 345 Z" fill="url(#eL)" filter="url(#eShadow)"/>
          <path d="M320 127 L174 236 Q164 243 174 250 L320 345 Z" fill="url(#eR)" filter="url(#eShadow)"/>
          <path d="M3 345 L144 226 Q160 214 176 226 L317 345 Z" fill="url(#eB)" filter="url(#eShadow)"/>
        </g>
        <path d="M0 127 L146 236" stroke="#e3a95f" strokeWidth=".8" opacity=".55" fill="none"/>
        <path d="M320 127 L174 236" stroke="#e3a95f" strokeWidth=".8" opacity=".55" fill="none"/>
        <path d="M3 345 L144 226 Q160 214 176 226 L317 345" stroke="url(#eEdge)" strokeWidth="1" fill="none"/>
        <path d="M.5 126 V338.5 Q.5 344.5 6.5 344.5 H313.5 Q319.5 344.5 319.5 338.5 V126" fill="none" stroke="#e3a95f" strokeWidth=".8" opacity=".45"/>
      </svg>

      
        <div className="env-loader" aria-label="Chargement">
          <div className="spin">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
          <div className="loader-txt caps">Chargement…</div>
        </div>
      </div>
      <div className="env-guest named">
        <div className="intro-label caps">{s.textes.introLabel}</div>
        <div className="text-3xl caps">{guest.name}</div>
        <div className="intro-places caps">{placesTxt}</div>
      </div>
      <button
        type="button"
        onClick={skipIntro}
        style={{ position: "absolute", bottom: 22, left: "50%", transform: "translateX(-50%)", background: "none", border: 0, color: "#e3a95f", opacity: 0.7, fontSize: 12, letterSpacing: 2, textTransform: "uppercase", cursor: "pointer", zIndex: 5 }}
      >
        Passer
      </button>
    </div>
  </div>

      {introHidden && (
        <button
          type="button"
          aria-label="Télécharger l'invitation"
          title="Télécharger l'invitation"
          onClick={downloadInvitation}
          style={{ position: "fixed", top: 14, right: 14, zIndex: 50, width: 42, height: 42, borderRadius: "50%", border: "1px solid rgba(227,169,95,.6)", background: "rgba(20,9,5,.75)", color: "#e3a95f", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", backdropFilter: "blur(6px)" }}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v12M7 10l5 5 5-5M4 20h16" />
          </svg>
        </button>
      )}

      <main className="card">
        <svg className="corner c-tl" viewBox="0 0 46 46"><path d={CORNER} /></svg>
        <svg className="corner c-tr" viewBox="0 0 46 46"><path d={CORNER} /></svg>
        <svg className="corner c-bl" viewBox="0 0 46 46"><path d={CORNER} /></svg>
        <svg className="corner c-br" viewBox="0 0 46 46"><path d={CORNER} /></svg>

        {/* ===================== HERO ===================== */}
        <header className="hero">
          <div className="guest-bar">
            <div className="lbl caps">{s.textes.introLabel}</div>
            <div className="text caps">{guest.name}</div>
            <div className="places caps">{placesTxt}</div>
            {showTable && <TableTag label={s.textes.tableLabel} name={guest.tableName!} />}
          </div>

          <div className="photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.medias.photo} alt="Les futurs mariés" />
            <div className="fade" />
          </div>
          <div className="photo-info">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={stdImg} className="std-img" src={s.medias.saveTheDate} alt="Save the date" crossOrigin="anonymous" />
            <div className="names2">{couple}</div>
            <div className="hr" style={{ margin: "12px auto 10px", width: "55%" }} dangerouslySetInnerHTML={{ __html: HEART }} />
            <div className="date2">{`${pad(D)}/${pad(M)}/${Y}`}</div>
            <div className="families-lbl script">{s.textes.familiesLbl}</div>
            <div className="families">Familles {s.familles}</div>
          </div>
        </header>

        {/* ===================== PETIT MESSAGE ===================== */}
        <section className="message">
          <div className="s-head">
            <div className="kicker caps">{s.textes.messageKicker}</div>
            <h2>{s.textes.messageTitre}</h2>
          </div>
          <div className="quote-mark">“</div>
          <p>{s.message}</p>
          <div className="verse">{s.verset}</div>
          <div className="sign script">{couple}</div>
        </section>

        <Orn />

        {/* ===================== PROGRAMME ===================== */}
        <section style={{ paddingTop: 20 }}>
          <div className="s-head">
            <div className="kicker caps">{s.textes.progKicker}</div>
            <h2>{s.textes.progTitre}</h2>
          </div>
          <div className="timeline">
            {s.programme.map((p, i) => (
              <div className="tl" key={i}>
                <div className="tl-icon">
                  <svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: PROGRAMME_ICONS[p.icone] || PROGRAMME_ICONS.alliances }} />
                </div>
                <div className="tl-body">
                  <div className="tl-time">{p.date ? `${formatDay(p.date)} · ${p.heure}` : p.heure}</div>
                  <div className="tl-title">{p.titre}</div>
                  <div className="tl-place">
                    {p.lieu}
                    {p.adresse && <small>{p.adresse}</small>}
                  </div>
                  {p.adresse && isReception(p) && (
                    <a
                      className="tl-map"
                      target="_blank"
                      rel="noopener"
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.lieu + ", " + p.adresse)}`}
                    >
                      <span dangerouslySetInnerHTML={{ __html: PIN }} style={{ display: "inline-flex" }} />
                      Google Maps
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <Orn />

        {/* ===================== SALLE ===================== */}
        <div className="venue">
          <div className="kicker caps">{s.textes.salleKicker}</div>
          <div className="venue-name">{s.salle.nom}</div>
          <div className="venue-addr">{s.salle.adresse}</div>
          <a className="maps-btn" href={mapsHref} target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24">
              <path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" fill="#f4dfb3" stroke="#3a1a08" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M9 4v13.5M15 6.5V20" stroke="#3a1a08" strokeWidth="1.5" />
              <path d="M5 15c2-1 3-4 6-4s4 3 8-1" fill="none" stroke="#c0392b" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="2 2" />
            </svg>
            {s.textes.mapsBtn}
          </a>
        </div>

        <Orn />

        {/* ===================== CALENDRIER ===================== */}
        <section style={{ paddingTop: 20 }}>
          <div className="s-head">
            <div className="kicker caps">{s.textes.calKicker}</div>
            <h2>{s.textes.calTitre}</h2>
          </div>
          <div className="cal-box">
            <div className="cal-month">{MOIS[M - 1]}</div>
            <div className="cal-year">{Y}</div>
            <div className="cal-grid">
              {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
                <div key={`dn${i}`} className="dn">
                  {d}
                </div>
              ))}
              {cal.map((c, i) =>
                c.d === D ? (
                  <div key={i} className={c.cls} dangerouslySetInnerHTML={{ __html: `${c.d}${HEART}` }} />
                ) : (
                  <div key={i} className={c.cls}>
                    {c.d ?? ""}
                  </div>
                )
              )}
            </div>
            <div className="cal-caption">
              <b>{`${JOURS[target.getDay()]} ${D} ${MOIS[M - 1]} ${Y}`}</b>
            </div>
          </div>
        </section>

        <Orn />

        {/* ===================== PASS QR ===================== */}
        <div className="pass">
          <div className="pass-top">
            <div className="s-head" style={{ marginBottom: 10 }}>
              <div className="kicker caps">{s.textes.passKicker}</div>
              <h2>{s.textes.passTitre}</h2>
            </div>
            <p>{locked ? s.textes.qrMsgAvant : s.textes.qrMsgJourJ}</p>
            <div className={`qr-wrap ${locked ? "locked" : ""}`}>
              <div className="qr-frame">
                <svg viewBox={`0 0 ${qr.n} ${qr.n}`} shapeRendering="crispEdges">
                  <path d={qr.d} fill="#140905" />
                </svg>
              </div>
              <div className="qr-lock">
                <svg viewBox="0 0 24 24">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
              </div>
            </div>
          </div>
          <div className="perfo" />
          <div className="pass-bottom">
            <div className="full">
              <span>Invité(e)</span>
              <b style={{ fontWeight: 500 }}>{guest.name}</b>
            </div>
            <div>
              <span>Places</span>
              <b style={{ fontWeight: 500 }}>{guest.places}</b>
            </div>
            <div>
              <span>Référence</span>
              <b className="ref" style={{ fontWeight: 500 }}>
                {guest.code}
              </b>
            </div>
            {showTable && (
              <div className="full">
                <span>{s.textes.tableLabel}</span>
                <b style={{ fontWeight: 500 }}>{guest.tableName}</b>
              </div>
            )}
          </div>
        </div>
        {!locked && (
          <div className="center" style={{ marginTop: 22 }}>
            <button className="btn" onClick={downloadPass}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 3v12M7 10l5 5 5-5M4 20h16" />
              </svg>
              {s.textes.telecharger}
            </button>
          </div>
        )}

        <footer>
          <div className="script">{couple}</div>
          <div className="tag caps">{s.hashtag}</div>
        </footer>
      </main>
    </div>
  );
}
