import React, { useState, useEffect, useRef, memo } from "react";
import { db } from "../firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { useToast } from "../context/ToastContext";
import { soundEffects } from "../utils/soundEffects";
import { LuxuryIcon } from "./LuxuryIcon";
import "./LaunchWaitlist.css";

// Official Grand Opening: Sunday, December 13, 2026 at 9:00 AM WAT (+01:00)
const LAUNCH_TIMESTAMP = new Date("2026-12-13T09:00:00+01:00").getTime();

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLive: boolean;
}

function getTimeRemaining(): TimeRemaining {
  const diff = LAUNCH_TIMESTAMP - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isLive: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, isLive: false };
}

/** Isolated countdown so 1s ticks never re-render the form and input typing never re-renders the timer. */
const LaunchCountdown = memo(() => {
  const [timeLeft, setTimeLeft] = useState<TimeRemaining>(() => getTimeRemaining());

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(getTimeRemaining());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (timeLeft.isLive) {
    return (
      <div className="lw-live-banner">
        <LuxuryIcon name="sparkle" size={20} color="#22c55e" />
        <span>WE ARE OFFICIALLY OPEN — WELCOME TO CAD CUTZ &amp; ICE</span>
      </div>
    );
  }

  return (
    <div className="lw-countdown-grid" aria-label="Countdown to December 13, 2026">
      {[
        { label: "DAYS", value: timeLeft.days },
        { label: "HOURS", value: timeLeft.hours },
        { label: "MINUTES", value: timeLeft.minutes },
        { label: "SECONDS", value: timeLeft.seconds },
      ].map((unit) => (
        <div key={unit.label} className="lw-time-card">
          <span className="lw-time-corner lw-time-corner--tl" />
          <span className="lw-time-corner lw-time-corner--br" />
          <div className="lw-time-value">
            {unit.value.toString().padStart(2, "0")}
          </div>
          <div className="lw-time-label">{unit.label}</div>
        </div>
      ))}
    </div>
  );
});

const LaunchWaitlist: React.FC = () => {
  const toast = useToast();

  // Uncontrolled input refs eliminate per-keystroke React re-renders (0ms INP overhead)
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submittedGuest, setSubmittedGuest] = useState<{ name: string; phone: string } | null>(null);

  const handleJoinWaitlist = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullName = nameRef.current?.value.trim() || "";
    const phone = phoneRef.current?.value.trim() || "";
    const email = emailRef.current?.value.trim() || "";

    if (!fullName || !phone) {
      toast.error("Please enter your name and WhatsApp/phone number.");
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, "waitlist"), {
        name: fullName,
        phone,
        email,
        status: "pending",
        createdAt: serverTimestamp(),
      });

      soundEffects.playSuccessChime();
      setSubmittedGuest({ name: fullName, phone });
      toast.success("You're on the VIP Grand Opening Waitlist!", "Waitlist Confirmed");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not submit waitlist form. Please try again.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="lw-section" id="launch-waitlist">
      <div className="lw-glow" />
      <div className="container lw-container">
        {/* Top Launch Header */}
        <div className="lw-header">
          <div className="lw-badge">
            <span className="lw-dot" />
            <LuxuryIcon name="crown" size={13} color="#c5a059" />
            <span>OFFICIAL GRAND OPENING • DECEMBER 13, 2026</span>
          </div>

          <h2 className="lw-title">
            The Grand <span className="gold-text italic">Launch Countdown</span>
          </h2>
          <p className="lw-subtitle">
            CAD CUTZ &amp; ICE officially opens its doors on <strong>Sunday, December 13, 2026</strong>.
            Reserve your spot on the VIP Waitlist for priority opening-day access and exclusive follow-ups.
          </p>
        </div>

        {/* Isolated Countdown */}
        <LaunchCountdown />

        {/* VIP Waitlist Card */}
        <div className="lw-card">
          {submittedGuest ? (
            <div className="lw-success">
              <div className="lw-success-ring">
                <LuxuryIcon name="check" size={28} color="#22c55e" />
              </div>
              <h3 className="lw-success-title">You're on the Official Launch Waitlist</h3>
              <p className="lw-success-desc">
                Thank you, <strong>{submittedGuest.name}</strong>. Our concierge team has saved your details and will reach out to{" "}
                <strong style={{ color: "#c5a059" }}>{submittedGuest.phone}</strong> ahead of December 13, 2026.
              </p>
              <button
                type="button"
                className="lw-reset-btn"
                onClick={() => setSubmittedGuest(null)}
              >
                Register Another Guest
              </button>
            </div>
          ) : (
            <form onSubmit={handleJoinWaitlist} className="lw-form">
              <div className="lw-form-header">
                <div>
                  <span className="lw-form-eyebrow">PRIORITY ACCESS</span>
                  <h3 className="lw-form-title">Join the Launch Waitlist</h3>
                </div>
                <span className="lw-form-pill">Dec 13 VIP</span>
              </div>

              <div className="lw-form-grid">
                <div className="lw-field">
                  <label className="lw-label" htmlFor="lw-name">Full Name *</label>
                  <input
                    id="lw-name"
                    ref={nameRef}
                    type="text"
                    className="lw-input"
                    placeholder="e.g. Chinedu Eze"
                    autoComplete="name"
                    required
                  />
                </div>

                <div className="lw-field">
                  <label className="lw-label" htmlFor="lw-phone">WhatsApp / Phone *</label>
                  <input
                    id="lw-phone"
                    ref={phoneRef}
                    type="tel"
                    inputMode="tel"
                    className="lw-input"
                    placeholder="e.g. 08012345678"
                    autoComplete="tel"
                    required
                  />
                </div>
              </div>

              <div className="lw-field">
                <label className="lw-label" htmlFor="lw-email">
                  Email <span className="lw-opt">(optional)</span>
                </label>
                <input
                  id="lw-email"
                  ref={emailRef}
                  type="email"
                  className="lw-input"
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>

              <button type="submit" className="lw-submit-btn" disabled={submitting}>
                {submitting ? (
                  <>
                    <span className="lw-spinner" />
                    <span>RESERVING YOUR SPOT...</span>
                  </>
                ) : (
                  <>
                    <LuxuryIcon name="crown" size={16} color="#000" />
                    <span>JOIN THE OFFICIAL WAITLIST</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default LaunchWaitlist;
