import { useState, useEffect } from "react";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt(): Promise<void>;
}

// Keys
const KEY_DISMISSED = "pwa_install_dismissed_at";
const KEY_INSTALLED = "pwa_installed";
// How long to suppress after dismiss: 30 days in ms
const SUPPRESS_MS = 30 * 24 * 60 * 60 * 1000;

function isSuppressed(): boolean {
  // If already installed as PWA
  if (localStorage.getItem(KEY_INSTALLED) === "true") return true;

  // If running in standalone (already installed)
  if (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as any).standalone === true
  ) return true;

  // If dismissed within suppress window
  const dismissedAt = localStorage.getItem(KEY_DISMISSED);
  if (dismissedAt) {
    const elapsed = Date.now() - parseInt(dismissedAt, 10);
    if (elapsed < SUPPRESS_MS) return true;
    // Window expired — clear so it can show again
    localStorage.removeItem(KEY_DISMISSED);
  }

  return false;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    // If already suppressed, do nothing — no listeners needed
    if (isSuppressed()) return;

    const handlePrompt = (e: Event) => {
      e.preventDefault();
      // Re-check suppression at the moment the event fires
      if (isSuppressed()) return;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsInstallable(true);
    };

    const handleInstalled = () => {
      localStorage.setItem(KEY_INSTALLED, "true");
      setIsInstallable(false);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handlePrompt);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handlePrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const promptInstall = async (): Promise<"accepted" | "dismissed" | "unavailable"> => {
    if (!deferredPrompt) return "unavailable";
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      localStorage.setItem(KEY_INSTALLED, "true");
      setIsInstallable(false);
      setDeferredPrompt(null);
    }
    return outcome;
  };

  const dismiss = () => {
    // Record dismissal timestamp — suppresses for 30 days
    localStorage.setItem(KEY_DISMISSED, Date.now().toString());
    setIsInstallable(false);
    setDeferredPrompt(null);
  };

  return { isInstallable, promptInstall, dismiss };
}
