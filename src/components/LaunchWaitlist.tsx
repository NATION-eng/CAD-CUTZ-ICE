import React, { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { useToast } from "../context/ToastContext";
import { soundEffects } from "../utils/soundEffects";
import { LuxuryIcon } from "./LuxuryIcon";
import { CORE_PACKAGES, EXTRA_SERVICES } from "../data/packages";
import "./LaunchWaitlist.css";

// Official Grand Opening: December 15, 2026 at 9:00 AM WAT (+01:00)
const LAUNCH_TIMESTAMP = new Date("2026-12-15T09:00:00+01:00").getTime();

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

const INTEREST_OPTIONS = [
  ...CORE_PACKAGES.map((p) => `${p.name} (₦${p.price.toLocaleString()})`),
  ...EXTRA_SERVICES.map((s) => `${s.name} (${s.priceLabel})`),
  "VIP Launch Day Experience",
];

const LaunchWaitlist: React.FC = () => {
  const toast = useToast();
  const [timeLeft, setTimeLeft] = useState<TimeRemaining>(() => getTimeRemaining());

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [interest, setInterest] = useState(INTEREST_OPTIONS[1]); // Special Cut default
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(getTimeRemaining());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleJoinWaitlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      toast.error("Please enter your name and WhatsApp/phone number.");
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, "waitlist"), {
        name: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        interest,
        note: note.trim(),
        status: "pending",
        createdAt: serverTimestamp(),
      });

      soundEffects.playSuccessChime();
      setSubmitted(true);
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
            <span>OFFICIAL GRAND OPENING • DECEMBER 15, 2026</span>
          </div>

          <h2 className="lw-title">
            The Grand <span className="gold-text italic">Launch Countdown</span>
          </h2>
          <p className="lw-subtitle">
            CAD CUTZ &amp; ICE officially opens its doors on <strong>December 15, 2026</strong>.
            Reserve your spot on the VIP Waitlist for priority opening-day access and exclusive follow-ups.
          </p>
        </div>

        {/* Sophisticated Countdown Grid */}
        {timeLeft.isLive ? (
          <div className="lw-live-banner">
            <LuxuryIcon name="sparkle" size={20} color="#22c55e" />
            <span>WE ARE OFFICIALLY OPEN — WELCOME TO CAD CUTZ &amp; ICE</span>
          </div>
        ) : (
          <div className="lw-countdown-grid" aria-label="Countdown to December 15, 2026">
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
        )}

        {/* VIP Waitlist Card */}
        <div className="lw-card">
          {submitted ? (
            <div className="lw-success">
              <div className="lw-success-ring">
                <LuxuryIcon name="check" size={28} color="#22c55e" />
              </div>
              <h3 className="lw-success-title">You're on the Official Launch Waitlist</h3>
              <p className="lw-success-desc">
                Thank you, <strong>{fullName}</strong>. Our concierge team has saved your details and will reach out to{" "}
                <strong style={{ color: "#c5a059" }}>{phone}</strong> ahead of December 15, 2026.
              </p>
              <button
                type="button"
                className="lw-reset-btn"
                onClick={() => {
                  setSubmitted(false);
                  setFullName("");
                  setPhone("");
                  setEmail("");
                  setNote("");
                }}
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
                <span className="lw-form-pill">Dec 15 VIP</span>
              </div>

              <div className="lw-form-grid">
                <div className="lw-field">
                  <label className="lw-label" htmlFor="lw-name">Full Name *</label>
                  <input
                    id="lw-name"
                    type="text"
                    className="lw-input"
                    placeholder="e.g. Chinedu Eze"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                <div className="lw-field">
                  <label className="lw-label" htmlFor="lw-phone">WhatsApp / Phone *</label>
                  <input
                    id="lw-phone"
                    type="tel"
                    className="lw-input"
                    placeholder="e.g. 08012345678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>

                <div className="lw-field">
                  <label className="lw-label" htmlFor="lw-email">
                    Email <span className="lw-opt">(optional)</span>
                  </label>
                  <input
                    id="lw-email"
                    type="email"
                    className="lw-input"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="lw-field">
                  <label className="lw-label" htmlFor="lw-interest">Preferred Service</label>
                  <select
                    id="lw-interest"
                    className="lw-input lw-select"
                    value={interest}
                    onChange={(e) => setInterest(e.target.value)}
                  >
                    {INTEREST_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="lw-field">
                <label className="lw-label" htmlFor="lw-note">
                  Note / Style Preference <span className="lw-opt">(optional)</span>
                </label>
                <input
                  id="lw-note"
                  type="text"
                  className="lw-input"
                  placeholder="Any preferred time or grooming request for launch day..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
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
