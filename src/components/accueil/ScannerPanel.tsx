// src/components/accueil/ScannerPanel.tsx
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
type DetectorCtor = { new (opts: { formats: string[] }): Detector; getSupportedFormats?: () => Promise<string[]> };

let audio: AudioContext | null = null;
/** À appeler dans le clic qui ouvre la caméra : les navigateurs n'autorisent le son qu'après un geste. */
export function prepareBeep() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {
    /* pas de son sur cet appareil */
  }
}
function feedback() {
  navigator.vibrate?.(90);
  if (audio?.state !== "running") return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.frequency.value = 1200;
  gain.gain.value = 0.2;
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.12);
}

/** Lecteur du navigateur s'il existe (Android) ; sinon jsQR (iPhone, Firefox, ordinateur). */
async function createReader(): Promise<(video: HTMLVideoElement) => Promise<string | null>> {
  const BD = (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector;
  try {
    if (BD && (await BD.getSupportedFormats?.())?.includes("qr_code")) {
      const detector = new BD({ formats: ["qr_code"] });
      return async (video) => (await detector.detect(video))[0]?.rawValue ?? null;
    }
  } catch {
    /* lecteur du navigateur inutilisable : jsQR */
  }
  const { default: jsQR } = await import("@/lib/accueil/jsqr");
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  return async (video) => {
    const scale = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" })?.data || null;
  };
}

/** Scan continu : chaque QR lu remplit la recherche et la caméra reste ouverte pour l'invité suivant. */
export function ScannerPanel({ onCode }: { onCode: (raw: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const last = useRef({ raw: "", at: 0 });
  const onCodeRef = useRef(onCode);
  onCodeRef.current = onCode;

  const accept = useCallback((raw: string) => {
    const now = performance.now();
    const since = now - last.current.at;
    // Même QR encore devant la caméra : ignoré 5 s. Autre QR : prêt après 1 s.
    if (last.current.raw && (since < 1000 || (raw === last.current.raw && since < 5000))) return;
    last.current = { raw, at: now };
    feedback();
    onCodeRef.current(raw);
  }, []);

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | null = null;
    let timer = 0;
    setError("");
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) return setError("La caméra ne marche que si le site est ouvert en https.");
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } } });
      } catch (e) {
        const none = (e as Error).name === "NotFoundError";
        if (!stopped) setError(none ? "Aucune caméra trouvée. Cherche l'invité par son code ou son nom." : "Autorise la caméra dans le navigateur pour lire les QR codes.");
        return;
      }
      const video = videoRef.current;
      if (stopped || !video) return stream.getTracks().forEach((t) => t.stop());
      video.srcObject = stream;
      await video.play().catch(() => {});
      const readQr = await createReader();
      const tick = async () => {
        if (stopped) return;
        try {
          const raw = video.videoWidth ? await readQr(video) : null;
          if (raw && !stopped) accept(raw);
        } catch {
          /* image illisible : on passe à la suivante */
        }
        timer = window.setTimeout(tick, 150);
      };
      void tick();
    })().catch(() => !stopped && setError("Le lecteur de QR n'a pas pu démarrer."));
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [attempt, accept]);

  return (
    <div className="relative flex h-[220px] w-full flex-none items-center justify-center overflow-hidden rounded-2xl bg-[#0c0a09] lg:h-[300px]">
      {error ? (
        <div className="flex flex-col items-center gap-3 p-5 text-center">
          <p role="alert" className="m-0 text-[15px] text-[#f5f5f4]">{error}</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="h-10 cursor-pointer rounded-xl border-0 bg-[#f59e0b] px-4 text-sm font-semibold text-[#1c1917]">
            Réessayer
          </button>
        </div>
      ) : (
        <>
          <video ref={videoRef} playsInline muted className="absolute inset-0 size-full object-cover" />
          <div aria-hidden="true" className="relative size-[170px] rounded-[18px] border-[3px] border-[#f59e0b]" />
        </>
      )}
    </div>
  );
}
