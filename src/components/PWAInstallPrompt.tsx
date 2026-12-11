import React, { useState, useEffect, useRef, startTransition } from "react";
import { usePWAInstall } from "../hooks/usePWAInstall";
import "./PWAInstallPrompt.css";

// Session guard — once shown per session, never re-arm
const SESSION_KEY = "pwa_prompt_shown_this_session";

const PWAInstallPrompt: React.FC = () => {
  const { isInstallable, promptInstall, dismiss } = usePWAInstall();
  const [visible, setVisible] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [success, setSuccess] = useState(false);
  const hasArmedRef = useRef(false);

  useEffect(() => {
    // Don't show if not installable
    if (!isInstallable) return;

    // Don't show again if already shown this browser session
    if (sessionStorage.getItem(SESSION_KEY) === "1") return;

    // Guard: only arm once per component lifetime
    if (hasArmedRef.current) return;
    hasArmedRef.current = true;

    let interactionListenersAttached = false;
    let showTimer: ReturnType<typeof setTimeout> | null = null;

    const show = () => {
      cleanup();
      if (sessionStorage.getItem(SESSION_KEY) === "1") return;
      // Yield to browser paint first so touchstart/mousedown exits in <1ms (INP-safe)
      showTimer = setTimeout(() => {
        if (sessionStorage.getItem(SESSION_KEY) === "1") return;
        sessionStorage.setItem(SESSION_KEY, "1");
        startTransition(() => {
          setVisible(true);
        });
      }, 0);
    };

    const cleanup = () => {
      if (interactionListenersAttached) {
        document.removeEventListener("touchstart", show);
        document.removeEventListener("mousedown", show);
        interactionListenersAttached = false;
      }
    };

    // Wait 2s after page load, then show on first interaction without blocking INP
    const initTimer = setTimeout(() => {
      interactionListenersAttached = true;
      document.addEventListener("touchstart", show, { once: true, passive: true });
      document.addEventListener("mousedown", show, { once: true, passive: true });
    }, 2000);

    return () => {
      clearTimeout(initTimer);
      if (showTimer) clearTimeout(showTimer);
      cleanup();
    };
  }, [isInstallable]);

  const handleInstall = async () => {
    setInstalling(true);
    const outcome = await promptInstall();
    setInstalling(false);
    if (outcome === "accepted") {
      setSuccess(true);
      setTimeout(() => setVisible(false), 2500);
    }
  };

  const handleDismiss = () => {
    setVisible(false);
    dismiss(); // stores timestamp, suppresses for 30 days
  };

  if (!isInstallable || !visible) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="pwa-backdrop" onClick={handleDismiss} />

      {/* Install Bottom Sheet */}
      <div className={`pwa-sheet ${visible ? "pwa-sheet--visible" : ""}`}>
        {success ? (
          <div className="pwa-success">
            <div className="pwa-success-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h3 className="pwa-success-title">Installed!</h3>
            <p className="pwa-success-sub">CAD CUTZ is now on your home screen.</p>
          </div>
        ) : (
          <>
            <div className="pwa-handle" />

            {/* Header */}
            <div className="pwa-header">
              <div className="pwa-app-identity">
                <div className="pwa-app-icon">
                  <img src="/icons/icon-192x192.png" alt="CAD CUTZ" width="52" height="52" />
                </div>
                <div className="pwa-app-info">
                  <span className="pwa-app-name">CAD CUTZ</span>
                  <span className="pwa-app-domain">Official Web App • Free</span>
                </div>
              </div>
              <button className="pwa-close-btn" onClick={handleDismiss} aria-label="Dismiss">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Feature Pills */}
            <div className="pwa-features">
              <div className="pwa-feature-pill">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                </svg>
                <span>Instant Booking</span>
              </div>
              <div className="pwa-feature-pill">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>Live Queue</span>
              </div>
              <div className="pwa-feature-pill">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.37 2 2 0 0 1 3.59 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                <span>WhatsApp Alerts</span>
              </div>
            </div>

            <p className="pwa-description">
              Add <strong>CAD CUTZ</strong> to your home screen for the full experience — no App Store needed.
            </p>

            <div className="pwa-actions">
              <button className="pwa-install-btn" onClick={handleInstall} disabled={installing}>
                {installing ? (
                  <><span className="pwa-spinner" /><span>Installing...</span></>
                ) : (
                  <>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                    <span>ADD TO HOME SCREEN</span>
                  </>
                )}
              </button>
              <button className="pwa-later-btn" onClick={handleDismiss}>
                Not now — don't ask again
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default PWAInstallPrompt;
