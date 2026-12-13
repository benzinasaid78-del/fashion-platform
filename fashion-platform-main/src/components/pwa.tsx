"use client";
import { useEffect, useState } from "react";

/** Registers the service worker that makes the site installable as an app. */
export function PwaRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}

type Prompt = Event & { prompt: () => Promise<void> };

/** "Instalar app" button: uses the browser's install prompt, or explains the steps on iPhone. Hidden once installed. */
export function InstallApp({ label = "Instalar la app", className = "" }: { label?: string; className?: string }) {
  const [evt, setEvt] = useState<Prompt | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
    setInstalled(!!standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as Prompt);
    };
    const onDone = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onDone);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onDone);
    };
  }, []);

  if (installed || (!evt && !ios)) return null;
  return (
    <div className={className}>
      <button
        type="button"
        className="underline"
        onClick={async () => {
          if (evt) {
            await evt.prompt();
            setEvt(null);
          } else setHelp((v) => !v);
        }}
      >
        {label}
      </button>
      {help && <p className="mt-2 text-xs normal-case tracking-normal">En Safari pulsa el botón Compartir y elige «Añadir a pantalla de inicio».</p>}
    </div>
  );
}
